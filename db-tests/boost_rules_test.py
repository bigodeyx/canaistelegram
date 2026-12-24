"""Database rules for paid boosts, moderation and protected fields.

Runs only against a throwaway local Postgres built from the project's migrations
(see db-tests/run.sh). It refuses any connection that is not a local socket.
"""
import json, os, sys, threading, uuid
import psycopg

DSN = os.environ.get("TEST_DATABASE_URL", "")
if "host=/" not in DSN:
    sys.exit("TEST_DATABASE_URL must point at a local socket test database")

OWNER, OTHER, ADMIN = (str(uuid.uuid4()) for _ in range(3))
CAT = str(uuid.uuid4())
results = []


def connect():
    return psycopg.connect(DSN, autocommit=True)


root = connect()


def sql(q, params=None, role=None, uid=None, conn=None):
    """Runs one statement, optionally as an API role with a signed-in user."""
    c = conn or root
    with c.transaction():
        cur = c.cursor()
        if role:
            claims = json.dumps({"sub": uid or "", "role": role})
            cur.execute("select set_config('request.jwt.claims', %s, true)", (claims,))
            cur.execute(f"set local role {role}")
        cur.execute(q, params)
        return cur.fetchall() if cur.description else cur.rowcount


def one(q, params=None, **kw):
    rows = sql(q, params, **kw)
    return rows[0][0] if rows else None


# Refusals the rules are expected to produce; any other error is a broken test.
REFUSALS = {"42501", "P0001", "P0002", "23503", "23505"}


def denied(q, params=None, **kw):
    """True when the database refuses the statement or it changes nothing."""
    try:
        r = sql(q, params, **kw)
    except psycopg.Error as e:
        if e.sqlstate not in REFUSALS:
            raise
        return True
    return r == 0 or r == []


def check(name, ok):
    results.append((name, bool(ok)))
    print(("ok   " if ok else "FAIL ") + name)


def as_owner(q, p=None):
    return sql(q, p, role="authenticated", uid=OWNER)


def as_admin(q, p=None):
    return sql(q, p, role="authenticated", uid=ADMIN)


def new_channel(slug, status="pending", owner=OWNER, **cols):
    cid = one(
        "insert into channels(slug,title,description,telegram_url,category_id,status,user_id) "
        "values (%s,%s,'descricao de teste com tamanho',%s,%s,'pending',%s) returning id",
        (slug, slug, f"https://t.me/{slug}", CAT, owner),
    )
    sets = dict(cols)
    if status != "pending":
        sets["status"] = status
    for k, v in sets.items():
        sql(f"update channels set {k} = %s where id = %s", (v, cid))
    return cid


def new_order(cid, amount=990, days=30, owner=OWNER):
    tx = uuid.uuid4().hex
    bid = one(
        "insert into boosts(channel_id,user_id,amount_cents,days,transaction_hash) values (%s,%s,%s,%s,%s) returning id",
        (cid, owner, amount, days, tx),
    )
    return bid, tx


def confirm(tx, cents=990, ref=None, conn=None):
    return one("select confirm_boost_payment(%s,%s,%s)", (tx, cents, ref), role="service_role", conn=conn)


def days_left(cid):
    return one("select round(extract(epoch from featured_until - now())/86400.0)::int from channels where id=%s", (cid,))


def ch(cid, col):
    return one(f"select {col} from channels where id=%s", (cid,))


def bo(bid, col):
    return one(f"select {col} from boosts where id=%s", (bid,))


def public_sees(cid):
    return one("select count(*) from channels where id=%s", (cid,), role="anon") == 1


def highlighted_publicly(cid):
    return one(
        "select count(*) from channels where id=%s and status='approved' and (is_editorial or featured_until > now())",
        (cid,), role="anon") == 1


# ---------------------------------------------------------------- setup
for u, mail in ((OWNER, "dono"), (OTHER, "outro"), (ADMIN, "admin")):
    sql("insert into auth.users(id,email) values (%s,%s)", (u, f"{mail}-{u[:6]}@test.local"))
sql("insert into user_roles(user_id,role) values (%s,'admin')", (ADMIN,))
sql("insert into categories(id,slug,name) values (%s,%s,'Teste')", (CAT, "teste-" + CAT[:6]))
sql("update app_settings set value='true' where key='boost_requires_approval'")

# ---------------------------------------------------------------- protected fields
r = as_owner(
    "insert into channels(slug,title,description,telegram_url,category_id,status,user_id,is_featured,is_editorial,"
    "featured_until,votes_up,votes_down,views,clicks) values (%s,'Forjado','descricao de teste com tamanho',"
    "'https://t.me/x',%s,'pending',%s,true,true,now()+interval '9 years',99999,5,88888,777) "
    "returning id,status,is_featured,is_editorial,featured_until,votes_up,votes_down,views,clicks,user_id::text",
    ("forjado-" + uuid.uuid4().hex[:6], CAT, OWNER))[0]
forged = r[0]
check("cadastro ignora destaque, datas, votos e visitas forjados", r[1:] == ("pending", False, False, None, 0, 0, 0, 0, OWNER))
check("usuário não cadastra grupo já aprovado", denied(
    "insert into channels(slug,title,description,telegram_url,category_id,status,user_id) "
    "values ('ja-aprovado','t','descricao de teste com tamanho','https://t.me/y',%s,'approved',%s) returning id",
    (CAT, OWNER), role="authenticated", uid=OWNER) or ch(one("select id from channels where slug='ja-aprovado'"), "status") == "pending")

for field, value in [("is_featured", "true"), ("is_editorial", "true"), ("featured_until", "now()+interval '1 year'"),
                     ("votes_up", "500"), ("votes_down", "500"), ("views", "500"), ("clicks", "500"),
                     ("slug", "'slug-trocado'"), ("user_id", f"'{OTHER}'"), ("status", "'approved'"),
                     ("status", "'rejected'"), ("created_at", "now()-interval '1 year'"), ("rejection_reason", "'x'")]:
    check(f"dono não altera {field}", denied(
        f"update channels set {field} = {value}, status = 'pending' where id = %s" if field != "status"
        else f"update channels set status = {value} where id = %s",
        (forged,), role="authenticated", uid=OWNER))
check("grupo forjado continua intacto", (ch(forged, "is_featured"), ch(forged, "votes_up"), ch(forged, "status")) == (False, 0, "pending"))
check("edição legítima do dono funciona", as_owner(
    "update channels set title='Novo título', telegram_url='https://t.me/novo', status='pending' where id=%s", (forged,)) == 1)
check("outro usuário não edita o grupo", denied("update channels set title='hack', status='pending' where id=%s", (forged,), role="authenticated", uid=OTHER))
check("visitante não edita o grupo", denied("update channels set title='hack' where id=%s", (forged,), role="anon"))

paid_ch = new_channel("pago-" + uuid.uuid4().hex[:6])
order, tx = new_order(paid_ch)
for name, q in [
    ("dono não cria pedido", f"insert into boosts(channel_id,user_id,amount_cents,status) values ('{paid_ch}','{OWNER}',990,'paid') returning id"),
    ("dono não marca pedido como pago", f"update boosts set status='paid' where id='{order}'"),
    ("dono não apaga pedido", f"delete from boosts where id='{order}'"),
    ("usuário não vira administrador", f"insert into user_roles(user_id,role) values ('{OWNER}','admin') returning id"),
    ("usuário não lê configurações internas", "select * from app_settings"),
    ("usuário não lê a auditoria", "select * from boost_events"),
    ("usuário não lê a fila de revisão", "select * from channel_reviews"),
    ("usuário não confirma pagamento", f"select confirm_boost_payment('{tx}',990,null)"),
    ("usuário não credita dias", f"select apply_boost_credits('{paid_ch}')"),
    ("usuário não registra reembolso", f"select register_boost_refund('{order}',990,'comprovante-1',null)"),
    ("usuário não vence pedidos", "select expire_stale_boost_orders()"),
]:
    check(name, denied(q, role="authenticated", uid=OWNER))
check("visitante não confirma pagamento", denied(f"select confirm_boost_payment('{tx}',990,null)", role="anon"))
check("visitante não pede reembolso", denied(f"select request_boost_refund('{order}',null)", role="anon"))
check("pedido continua aguardando pagamento", bo(order, "status") == "pending")
check("servidor não muda moderação nem destaque por escrita direta", (
    sql("update channels set status='approved', is_featured=true, featured_until=now()+interval '30 days' where id=%s", (paid_ch,), role="service_role"),
    ch(paid_ch, "status"), ch(paid_ch, "is_featured"), ch(paid_ch, "featured_until"))[1:] == ("pending", False, None))
check("servidor não marca pago por escrita direta", (
    sql("update boosts set status='paid', expires_at=now()+interval '30 days' where id=%s", (order,), role="service_role"),
    bo(order, "status"))[1] == "pending")

# ---------------------------------------------------------------- votes and visits keep working
live = new_channel("publico-" + uuid.uuid4().hex[:6], status="approved")
live_slug = ch(live, "slug")
sql("select vote_channel(%s,true)", (live_slug,), role="anon")
sql("select vote_channel(%s,false)", (live_slug,), role="anon")
sql("select increment_channel_views(%s)", (live_slug,), role="anon")
check("votos e visitas continuam funcionando pelas operações autorizadas", (ch(live, "votes_up"), ch(live, "votes_down"), ch(live, "views")) == (1, 1, 1))
sql("select vote_channel(%s,true)", (ch(paid_ch, "slug"),), role="anon")
check("grupo pendente não recebe voto", ch(paid_ch, "votes_up") == 0)

# ---------------------------------------------------------------- payment
check("valor incorreto não confirma", confirm(tx, 100) == "amount_mismatch" and bo(order, "status") == "pending")
check("valor incorreto fica registrado", one("select count(*) from boost_events where boost_id=%s and event='amount_mismatch'", (order,)) == 1)
check("transação desconhecida não confirma", confirm("nao-existe-" + uuid.uuid4().hex) == "not_found")
check("pagamento válido confirma", confirm(tx, 990, "E2E-" + tx) == "paid")
check("pagamento não aprova nem destaca o grupo", (ch(paid_ch, "status"), ch(paid_ch, "is_featured"), ch(paid_ch, "featured_until")) == ("pending", False, None))
check("grupo pago e pendente não aparece ao público", not public_sees(paid_ch) and not highlighted_publicly(paid_ch))
check("aviso repetido não duplica", confirm(tx, 990, "E2E-" + tx) == "paid"
      and one("select count(*) from boost_events where boost_id=%s and event='payment_confirmed'", (order,)) == 1)
check("transação não pode ser reutilizada em outro pedido", denied(
    "insert into boosts(channel_id,user_id,amount_cents,transaction_hash) values (%s,%s,990,%s) returning id", (live, OWNER, tx)))
order_b, tx_b = new_order(live)
check("comprovante do pagamento não vale para outro pedido", confirm(tx_b, 990, "E2E-" + tx) == "reference_reused" and bo(order_b, "status") == "pending")

as_admin("update channels set status='approved' where id=%s", (paid_ch,))
check("aprovação inicia 30 dias de destaque", days_left(paid_ch) == 30 and ch(paid_ch, "is_featured") and bo(order, "activated_at") is not None)
check("grupo aprovado aparece em destaque ao público", public_sees(paid_ch) and highlighted_publicly(paid_ch))
check("crédito fica registrado", one("select count(*) from boost_events where boost_id=%s and event='credited'", (order,)) == 1)
order2, tx2 = new_order(paid_ch)
confirm(tx2)
check("segundo pagamento soma 30 dias sem perder os restantes", days_left(paid_ch) == 60)
sql("select apply_boost_credits(%s)", (paid_ch,))
check("recalcular não credita em dobro", days_left(paid_ch) == 60)

twice = new_channel("dois-" + uuid.uuid4().hex[:6])
(o1, t1), (o2, t2) = new_order(twice), new_order(twice)
confirm(t1), confirm(t2)
check("dois pagamentos em grupo pendente aguardam aprovação", ch(twice, "featured_until") is None and not public_sees(twice))
as_admin("update channels set status='approved' where id=%s", (twice,))
check("dois pagamentos viram 60 dias a partir da aprovação", days_left(twice) == 60)

# Simultaneous notices for the same payment.
race = new_channel("corrida-" + uuid.uuid4().hex[:6], status="approved")
o_r, t_r = new_order(race)
answers, conns = [], [connect() for _ in range(8)]
barrier = threading.Barrier(8)
def fire(c):
    barrier.wait()
    answers.append(confirm(t_r, conn=c))
threads = [threading.Thread(target=fire, args=(c,)) for c in conns]
[t.start() for t in threads]; [t.join() for t in threads]; [c.close() for c in conns]
check("oito avisos simultâneos creditam uma única vez", answers == ["paid"] * 8 and days_left(race) == 30
      and one("select count(*) from boost_events where boost_id=%s and event in ('payment_confirmed','credited')", (o_r,)) == 2)

late = new_channel("tardio-" + uuid.uuid4().hex[:6], status="approved")
o_l, t_l = new_order(late)
sql("update boosts set created_at = now() - interval '3 days' where id=%s", (o_l,))
check("pedido sem pagamento vence após 24 horas", one("select expire_stale_boost_orders()", role="service_role") >= 1 and bo(o_l, "status") == "expired")
check("pagamento tardio ainda é reconhecido", confirm(t_l) == "paid" and days_left(late) == 30)

# ---------------------------------------------------------------- rejection, resubmission, refund
rej = new_channel("recusado-" + uuid.uuid4().hex[:6])
o_j, t_j = new_order(rej)
confirm(t_j)
as_admin("update channels set status='rejected', rejection_reason='Link inválido' where id=%s", (rej,))
check("recusa mantém o crédito e guarda o motivo", bo(o_j, "status") == "paid" and bo(o_j, "activated_at") is None
      and one("select rejection_reason from channels where id=%s", (rej,), role="authenticated", uid=OWNER) == "Link inválido")
check("grupo recusado não aparece ao público", not public_sees(rej))
as_owner("update channels set telegram_url='https://t.me/corrigido', status='pending' where id=%s", (rej,))
check("dono corrige e reenvia para análise", ch(rej, "status") == "pending" and not public_sees(rej))
as_admin("update channels set status='approved' where id=%s", (rej,))
check("aprovação após correção usa o crédito e limpa o motivo", days_left(rej) == 30 and ch(rej, "rejection_reason") is None)

ref = new_channel("reembolso-" + uuid.uuid4().hex[:6])
o_f, t_f = new_order(ref)
confirm(t_f)
as_admin("update channels set status='rejected' where id=%s", (ref,))
check("outro usuário não pede reembolso do pedido", denied("select request_boost_refund(%s,'x')", (o_f,), role="authenticated", uid=OTHER))
check("dono pede reembolso sem reenviar", one("select request_boost_refund(%s,'Desisti')", (o_f,), role="authenticated", uid=OWNER) == "refund_requested")
check("pedido de reembolso repetido não duplica", one("select request_boost_refund(%s,'de novo')", (o_f,), role="authenticated", uid=OWNER) == "refund_requested"
      and one("select count(*) from boost_events where boost_id=%s and event='refund_requested'", (o_f,)) == 1)
as_owner("update channels set status='pending' where id=%s", (ref,))
as_admin("update channels set status='approved' where id=%s", (ref,))
check("crédito com reembolso pedido não vira destaque", ch(ref, "featured_until") is None and not highlighted_publicly(ref))
check("reembolso exige comprovante", denied("select register_boost_refund(%s,990,'',null)", (o_f,), role="authenticated", uid=ADMIN))
check("reembolso não passa do valor pago", denied("select register_boost_refund(%s,5000,'cmp-1',null)", (o_f,), role="authenticated", uid=ADMIN))
check("admin registra reembolso", one("select register_boost_refund(%s,990,%s,'Recusado')", (o_f, "cmp-" + t_f), role="authenticated", uid=ADMIN) == "refunded")
row = sql("select status, refund_amount_cents, refund_reference, refunded_by::text, refunded_at is not null, refund_reason, amount_cents from boosts where id=%s", (o_f,))[0]
check("reembolso guarda valor, comprovante, responsável, data e motivo", row == ("refunded", 990, "cmp-" + t_f, ADMIN, True, "Recusado", 990))
check("reembolso não é registrado duas vezes", denied("select register_boost_refund(%s,990,'cmp-outro',null)", (o_f,), role="authenticated", uid=ADMIN))
check("mesmo comprovante não serve para outro reembolso", denied("select register_boost_refund(%s,990,%s,null)", (o_j, "cmp-" + t_f), role="authenticated", uid=ADMIN))
check("dono não pede reembolso de destaque já em uso", denied("select request_boost_refund(%s,'x')", (o_j,), role="authenticated", uid=OWNER))
as_admin("select register_boost_refund(%s,990,%s,'Removido na revisão')", (o_j, "cmp-" + t_j))
check("reembolso de destaque em uso encerra o destaque", ch(rej, "featured_until") is None and not ch(rej, "is_featured"))
check("histórico financeiro impede excluir o grupo", denied("delete from channels where id=%s", (ref,), role="authenticated", uid=OWNER)
      and denied("delete from channels where id=%s", (ref,), role="authenticated", uid=ADMIN) and ch(ref, "id") is not None)
free = new_channel("sem-pagamento-" + uuid.uuid4().hex[:6])
check("grupo sem pagamento pode ser excluído pelo dono", as_owner("delete from channels where id=%s", (free,)) == 1)

# ---------------------------------------------------------------- re-moderation, expiry, editorial
as_owner("update channels set telegram_url='https://t.me/outro-destino', status='pending' where id=%s", (twice,))
check("alterar o link de grupo aprovado tira do ar até nova análise", ch(twice, "status") == "pending" and not public_sees(twice) and not ch(twice, "is_featured"))
check("grupo em nova análise sai dos destaques", not highlighted_publicly(twice))

sql("update channels set featured_until = now() - interval '1 minute' where id=%s", (race,))
check("destaque vencido sai dos destaques e o grupo continua listado", not ch(race, "is_featured") and not highlighted_publicly(race) and public_sees(race))

edit = new_channel("editorial-" + uuid.uuid4().hex[:6], status="approved")
check("dono não liga destaque editorial", denied("update channels set is_editorial=true, status='pending' where id=%s", (edit,), role="authenticated", uid=OWNER))
as_admin("update channels set is_editorial=true where id=%s", (edit,))
check("admin liga destaque editorial permanente, com registro", ch(edit, "is_featured") and ch(edit, "featured_until") is None
      and one("select count(*) from moderation_logs where channel_id=%s and action='editorial_on' and moderator_id=%s", (edit, ADMIN)) == 1)
o_e, t_e = new_order(edit)
confirm(t_e)
sql("update channels set featured_until = now() - interval '1 minute' where id=%s", (edit,))
check("impulsionamento vencido não derruba o destaque editorial", ch(edit, "is_featured") and highlighted_publicly(edit))
pend_ed = new_channel("editorial-pendente-" + uuid.uuid4().hex[:6])
as_admin("update channels set is_editorial=true where id=%s", (pend_ed,))
check("destaque editorial só vale para grupo aprovado", not ch(pend_ed, "is_featured") and not highlighted_publicly(pend_ed))

# ---------------------------------------------------------------- behaviour kept for the version published before this change
sql("update app_settings set value='false' where key='boost_requires_approval'")
old = new_channel("versao-anterior-" + uuid.uuid4().hex[:6])
o_o, t_o = new_order(old)
sql("update boosts set status='paid', paid_at=now(), expires_at=now()+interval '30 days' where id=%s", (o_o,), role="service_role")
sql("update channels set is_featured=true, featured_until=now()+interval '30 days', status='approved' where id=%s", (old,), role="service_role")
check("com a chave desligada o site publicado segue como antes, sem crédito em dobro", ch(old, "status") == "approved" and days_left(old) == 30
      and one("select count(*) from channel_reviews where channel_id=%s and reviewed_at is null", (old,)) == 1)
sql("update app_settings set value='true' where key='boost_requires_approval'")

# ---------------------------------------------------------------- public directory aggregate
before = sql("select * from public.get_approved_directory_stats()", role="anon")[0]
sql("""
  insert into channels(slug,title,description,telegram_url,category_id,status,type,views,is_adult,user_id)
  select 'counts-fixture-' || n, 'Counts fixture', 'Descrição de teste', 'https://t.me/countsfixture',
         %s, 'approved', case when n %% 2 = 0 then 'group' else 'channel' end,
         3, n %% 2 = 0, %s
  from generate_series(1,1201) as n
""", (CAT, OWNER))
new_channel("counts-pending", views=100000)
new_channel("counts-rejected", status="rejected", views=100000)
expected = (before[0] + 601, before[1] + 600, before[2] + 3603)
check("agregado inclui mais de 1000 aprovados e exclui pendentes/recusados", 
      sql("select * from public.get_approved_directory_stats()", role="anon") == [expected])
check("agregado preserva contadores para dono e administrador", 
      as_owner("select * from public.get_approved_directory_stats()") == [expected]
      and as_admin("select * from public.get_approved_directory_stats()") == [expected])
check("agregado respeita RLS e não é SECURITY DEFINER",
      one("select not prosecdef from pg_proc where oid='public.get_approved_directory_stats()'::regprocedure"))
# ---------------------------------------------------------------- homepage snapshot
home = sql("select public.get_public_homepage_snapshot()", role="anon")[0][0]
check("homepage mantém contadores e limites públicos", home["counts"] == dict(zip(("channels","groups","views"),expected))
      and len(home["featured"]) <= 6 and len(home["popular"]) == 8 and len(home["recent"]) == 8)
card_keys = {"id","slug","title","description","type","status","votes_up","views","is_adult",
             "is_featured","is_editorial","featured_until","image_url","category"}
all_cards = home["featured"] + home["popular"] + home["recent"]
check("snapshot exclui grupos privados, adultos e não aprovados e campos privados",
      all(set(c) == card_keys and c["status"] == "approved" and not c["is_adult"] for c in all_cards))
for section, ordering, where, limit in [
    ("featured", "featured_until desc nulls last,votes_up desc,id", "and (is_editorial or featured_until>now())", 6),
    ("popular", "votes_up desc,views desc,title,id", "", 8),
    ("recent", "created_at desc,votes_up desc,id", "", 8),
]:
    expected_ids = [r[0] for r in sql(
        f"select id::text from channels where status='approved' and not is_adult {where} order by {ordering} limit {limit}", role="anon")]
    check(f"snapshot preserva seleção e ordem {section}", [c["id"] for c in home[section]] == expected_ids)
check("snapshot usa RLS como invocador",
      one("select not prosecdef from pg_proc where oid='public.get_public_homepage_snapshot()'::regprocedure"))
check("snapshot de admin e proprietário não inclui registros privados",
      as_owner("select public.get_public_homepage_snapshot()")[0][0]["counts"] == home["counts"]
      and as_admin("select public.get_public_homepage_snapshot()")[0][0]["counts"] == home["counts"]
      and all(c["status"] == "approved" and not c["is_adult"]
        for role_home in [as_owner("select public.get_public_homepage_snapshot()")[0][0],
                          as_admin("select public.get_public_homepage_snapshot()")[0][0]]
        for key in ("featured","popular","recent") for c in role_home[key]))
# ---------------------------------------------------------------- content-specific sitemap timestamps
lastmod_id = new_channel("lastmod-" + uuid.uuid4().hex[:6], status="approved")
lastmod_slug = ch(lastmod_id, "slug")
stamp = ch(lastmod_id, "content_updated_at")
activity_before = ch(lastmod_id, "updated_at")
check("novo grupo aprovado tem data de conteúdo", stamp is not None)
owner_pending = new_channel("lastmod-owner-" + uuid.uuid4().hex[:6])
owner_stamp = ch(owner_pending, "content_updated_at")
as_owner("update channels set content_updated_at='2099-01-01' where id=%s", (owner_pending,))
check("dono não falsifica data de conteúdo de grupo pendente", ch(owner_pending, "content_updated_at") == owner_stamp)
sql("select pg_sleep(0.002)")
sql("select vote_channel(%s,true)", (lastmod_slug,), role="anon")
sql("select vote_channel(%s,false)", (lastmod_slug,), role="anon")
sql("select increment_channel_views(%s)", (lastmod_slug,), role="anon")
check("votos e visitas não alteram lastmod, updated_at existente segue ativo",
      ch(lastmod_id, "content_updated_at") == stamp and ch(lastmod_id, "updated_at") > activity_before)
sql("update channels set title=title, clicks=clicks+1, content_updated_at='2099-01-01' where id=%s", (lastmod_id,))
check("alteração sem mudança de conteúdo e data forjada não alteram lastmod",
      ch(lastmod_id, "content_updated_at") == stamp)
sql("select pg_sleep(0.002)")
as_admin("update channels set title='Título revisado', description='Descrição revisada de teste' where id=%s", (lastmod_id,))
edit_stamp = ch(lastmod_id, "content_updated_at")
check("título ou descrição revisados atualizam lastmod", edit_stamp > stamp)
sql("select pg_sleep(0.002)")
as_admin("update channels set image_url='https://example.invalid/image.png' where id=%s", (lastmod_id,))
image_stamp = ch(lastmod_id, "content_updated_at")
check("imagem revisada atualiza lastmod", image_stamp > edit_stamp)
sql("select pg_sleep(0.002)")
as_admin("update channels set telegram_url='https://t.me/lastmodrevised' where id=%s", (lastmod_id,))
link_stamp = ch(lastmod_id, "content_updated_at")
check("link de entrada revisado atualiza lastmod", link_stamp > image_stamp)
as_admin("update channels set is_editorial=true where id=%s", (lastmod_id,))
check("destaque editorial não altera lastmod da página do grupo", ch(lastmod_id, "content_updated_at") == link_stamp)
sql("select pg_sleep(0.002)")
as_admin("update channels set status='pending' where id=%s", (lastmod_id,))
pending_stamp = ch(lastmod_id, "content_updated_at")
sql("select pg_sleep(0.002)")
as_admin("update channels set status='approved' where id=%s", (lastmod_id,))
check("reaprovação atualiza lastmod e mantém filtro público", ch(lastmod_id, "content_updated_at") > pending_stamp > link_stamp and public_sees(lastmod_id))

# Simulate an existing row with no trusted historical date. Disabling the
# trigger is permitted only in this throwaway cluster, not in application code.
sql("alter table channels disable trigger channels_content_lastmod")
try:
    sql("update channels set content_updated_at=null where id=%s", (lastmod_id,))
finally:
    sql("alter table channels enable trigger channels_content_lastmod")
sql("select increment_channel_views(%s)", (lastmod_slug,), role="anon")
check("grupo histórico sem data confiável permanece sem data após visitas", ch(lastmod_id, "content_updated_at") is None)
as_admin("update channels set description='Descrição confiável após a migração' where id=%s", (lastmod_id,))
check("grupo histórico recebe data somente após alteração relevante", ch(lastmod_id, "content_updated_at") is not None)

failed = [n for n, ok in results if not ok]
print(f"\n{len(results) - len(failed)} de {len(results)} regras confirmadas")
sys.exit(1 if failed else 0)
