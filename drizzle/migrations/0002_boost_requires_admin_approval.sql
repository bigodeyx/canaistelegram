-- Paid boosts need admin approval; protected fields are enforced by the database.

-- 1. Settings readable only by the server and by database functions.
CREATE TABLE public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.app_settings FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.app_settings TO service_role;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
-- false keeps the behaviour of the published site until the new version goes live.
INSERT INTO public.app_settings (key, value) VALUES ('boost_requires_approval', 'false'::jsonb);

CREATE FUNCTION public.boost_requires_approval() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((SELECT value = 'true'::jsonb FROM public.app_settings WHERE key = 'boost_requires_approval'), true)
$$;
REVOKE ALL ON FUNCTION public.boost_requires_approval() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.boost_requires_approval() TO service_role;

-- 2. New columns.
ALTER TABLE public.channels
  ADD COLUMN is_editorial boolean NOT NULL DEFAULT false,
  ADD COLUMN rejection_reason text;
COMMENT ON COLUMN public.channels.is_editorial IS 'Permanent editorial highlight chosen by an admin; independent of paid boosts.';
COMMENT ON COLUMN public.channels.featured_until IS 'End of the paid highlight; only database functions change it.';
COMMENT ON COLUMN public.channels.is_featured IS 'Derived on every write: approved and (editorial or paid highlight still running). Readers must also check featured_until.';

ALTER TABLE public.boosts
  ADD COLUMN paid_amount_cents integer,
  ADD COLUMN payment_reference text,
  ADD COLUMN activated_at timestamptz,
  ADD COLUMN starts_at timestamptz,
  ADD COLUMN refund_requested_at timestamptz,
  ADD COLUMN refund_requested_by uuid,
  ADD COLUMN refund_reason text,
  ADD COLUMN refunded_at timestamptz,
  ADD COLUMN refunded_by uuid,
  ADD COLUMN refund_amount_cents integer,
  ADD COLUMN refund_reference text;
COMMENT ON COLUMN public.boosts.activated_at IS 'When the paid days were credited to the channel; null while the payment waits for approval.';

-- 3. Audit trail of payment and refund operations.
CREATE TABLE public.boost_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  boost_id uuid REFERENCES public.boosts(id) ON DELETE SET NULL,
  channel_id uuid,
  event text NOT NULL,
  actor_id uuid,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX boost_events_boost_idx ON public.boost_events (boost_id, created_at DESC);
CREATE INDEX boost_events_created_idx ON public.boost_events (created_at DESC);
REVOKE ALL ON public.boost_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.boost_events TO authenticated;
GRANT ALL ON public.boost_events TO service_role;
ALTER TABLE public.boost_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY boost_events_admin_read ON public.boost_events FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

-- 4. Queue of groups that went live through a payment without an admin review.
CREATE TABLE public.channel_reviews (
  channel_id uuid PRIMARY KEY REFERENCES public.channels(id) ON DELETE CASCADE,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid,
  outcome text
);
CREATE INDEX channel_reviews_open_idx ON public.channel_reviews (created_at) WHERE reviewed_at IS NULL;
REVOKE ALL ON public.channel_reviews FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON public.channel_reviews TO authenticated;
GRANT ALL ON public.channel_reviews TO service_role;
ALTER TABLE public.channel_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY channel_reviews_admin_read ON public.channel_reviews FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY channel_reviews_admin_update ON public.channel_reviews FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

-- 5. Field protection on channels. Votes and visit counters keep working through
--    vote_channel / increment_channel_views, which run with the owner's rights.
CREATE FUNCTION public.channels_guard() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  actor text := current_user;
  is_admin boolean := false;
BEGIN
  IF actor = 'authenticated' THEN
    is_admin := public.has_role(auth.uid(), 'admin');
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF actor IN ('anon', 'authenticated') AND NOT is_admin THEN
      NEW.status := 'pending';
      NEW.user_id := auth.uid();
      NEW.is_editorial := false;
      NEW.featured_until := NULL;
      NEW.votes_up := 0;
      NEW.votes_down := 0;
      NEW.views := 0;
      NEW.clicks := 0;
      NEW.rejection_reason := NULL;
      NEW.created_at := now();
    ELSIF actor = 'service_role' THEN
      NEW.featured_until := NULL;
    END IF;
  ELSIF actor = 'service_role' THEN
    -- Server code changes moderation and highlight only through the dedicated functions.
    NEW.status := OLD.status;
    NEW.featured_until := OLD.featured_until;
    NEW.is_editorial := OLD.is_editorial;
    NEW.rejection_reason := OLD.rejection_reason;
  ELSIF actor IN ('anon', 'authenticated') THEN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.slug IS DISTINCT FROM OLD.slug
       OR NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.votes_up IS DISTINCT FROM OLD.votes_up
       OR NEW.votes_down IS DISTINCT FROM OLD.votes_down
       OR NEW.views IS DISTINCT FROM OLD.views
       OR NEW.clicks IS DISTINCT FROM OLD.clicks
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
       OR NEW.featured_until IS DISTINCT FROM OLD.featured_until THEN
      RAISE EXCEPTION 'Campo protegido: este dado não pode ser alterado diretamente.' USING ERRCODE = '42501';
    END IF;
    IF NOT is_admin THEN
      IF NEW.is_editorial IS DISTINCT FROM OLD.is_editorial
         OR NEW.is_featured IS DISTINCT FROM OLD.is_featured
         OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
         OR NEW.status <> 'pending' THEN
        RAISE EXCEPTION 'Campo protegido: este dado não pode ser alterado diretamente.' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  IF NEW.status = 'approved' THEN
    NEW.rejection_reason := NULL;
  END IF;
  NEW.is_featured := NEW.status = 'approved'
    AND (NEW.is_editorial OR (NEW.featured_until IS NOT NULL AND NEW.featured_until > now()));
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.channels_guard() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER channels_a_guard BEFORE INSERT OR UPDATE ON public.channels
  FOR EACH ROW EXECUTE FUNCTION public.channels_guard();

-- 6. Financial history survives: a group with a confirmed payment cannot be deleted.
CREATE FUNCTION public.channels_keep_financial_history() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.boosts b
             WHERE b.channel_id = OLD.id AND b.status IN ('paid', 'refund_requested', 'refunded')) THEN
    RAISE EXCEPTION 'Este item tem pagamentos registrados e não pode ser excluído.' USING ERRCODE = '23503';
  END IF;
  RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION public.channels_keep_financial_history() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER channels_keep_financial_history BEFORE DELETE ON public.channels
  FOR EACH ROW EXECUTE FUNCTION public.channels_keep_financial_history();

-- 7. Crediting paid days: one place, row-locked, safe to call any number of times.
CREATE FUNCTION public.apply_boost_credits(_channel_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.channels%ROWTYPE;
  b public.boosts%ROWTYPE;
  until_ts timestamptz;
  base_ts timestamptz;
BEGIN
  SELECT * INTO c FROM public.channels WHERE id = _channel_id FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;

  IF c.status <> 'approved' THEN
    IF NOT public.boost_requires_approval()
       AND c.status = 'pending'
       AND EXISTS (SELECT 1 FROM public.boosts x WHERE x.channel_id = _channel_id AND x.status = 'paid' AND x.activated_at IS NULL) THEN
      -- Behaviour of the site version published before this change; it stops when the setting is turned on.
      INSERT INTO public.channel_reviews (channel_id, reason)
        VALUES (_channel_id, 'Publicado por pagamento, sem análise')
        ON CONFLICT (channel_id) DO UPDATE SET reviewed_at = NULL, reviewed_by = NULL, outcome = NULL, created_at = now();
      INSERT INTO public.boost_events (channel_id, event) VALUES (_channel_id, 'auto_approved_by_payment');
      UPDATE public.channels SET status = 'approved' WHERE id = _channel_id; -- its trigger credits the days
    END IF;
    RETURN;
  END IF;

  until_ts := c.featured_until;
  FOR b IN
    SELECT * FROM public.boosts
    WHERE channel_id = _channel_id AND status = 'paid' AND activated_at IS NULL
    ORDER BY paid_at NULLS LAST, created_at, id
    FOR UPDATE
  LOOP
    base_ts := greatest(coalesce(until_ts, now()), now());
    until_ts := base_ts + make_interval(days => b.days);
    UPDATE public.boosts SET activated_at = now(), starts_at = base_ts, expires_at = until_ts WHERE id = b.id;
    INSERT INTO public.boost_events (boost_id, channel_id, event, details)
      VALUES (b.id, _channel_id, 'credited', jsonb_build_object('days', b.days, 'from', base_ts, 'until', until_ts));
  END LOOP;

  IF until_ts IS DISTINCT FROM c.featured_until THEN
    UPDATE public.channels SET featured_until = until_ts WHERE id = _channel_id;
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.apply_boost_credits(uuid) FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.channels_after_approval() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.apply_boost_credits(NEW.id);
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.channels_after_approval() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER channels_after_approval AFTER UPDATE OF status ON public.channels
  FOR EACH ROW WHEN (NEW.status = 'approved' AND OLD.status IS DISTINCT FROM 'approved')
  EXECUTE FUNCTION public.channels_after_approval();

-- Editorial highlights are an admin decision and leave a record.
CREATE FUNCTION public.channels_log_editorial() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.moderation_logs (channel_id, channel_title, action, moderator_id, moderator_name)
  VALUES (NEW.id, NEW.title, CASE WHEN NEW.is_editorial THEN 'editorial_on' ELSE 'editorial_off' END, auth.uid(),
          (SELECT coalesce(p.display_name, p.email) FROM public.profiles p WHERE p.user_id = auth.uid()));
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.channels_log_editorial() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER channels_log_editorial AFTER UPDATE OF is_editorial ON public.channels
  FOR EACH ROW WHEN (NEW.is_editorial IS DISTINCT FROM OLD.is_editorial)
  EXECUTE FUNCTION public.channels_log_editorial();

-- 8. Field protection on orders.
CREATE FUNCTION public.boosts_guard() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  actor text := current_user;
  legacy_paid boolean := false;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF actor IN ('anon', 'authenticated', 'service_role') THEN
      NEW.status := 'pending';
      NEW.paid_at := NULL; NEW.expires_at := NULL; NEW.activated_at := NULL; NEW.starts_at := NULL;
      NEW.paid_amount_cents := NULL; NEW.payment_reference := NULL;
      NEW.refund_requested_at := NULL; NEW.refund_requested_by := NULL; NEW.refund_reason := NULL;
      NEW.refunded_at := NULL; NEW.refunded_by := NULL; NEW.refund_amount_cents := NULL; NEW.refund_reference := NULL;
    END IF;
    RETURN NEW;
  END IF;

  IF actor IN ('anon', 'authenticated', 'service_role') THEN
    -- The site version published before this change marks the order paid by writing the row.
    legacy_paid := actor = 'service_role' AND NOT public.boost_requires_approval()
      AND OLD.status IN ('pending', 'expired') AND NEW.status = 'paid';
    NEW := OLD;
    IF legacy_paid THEN
      NEW.status := 'paid';
    END IF;
  END IF;

  IF NEW.status = 'paid' AND OLD.status IN ('pending', 'expired') THEN
    NEW.paid_at := now();
    NEW.activated_at := NULL; NEW.starts_at := NULL; NEW.expires_at := NULL;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.boosts_guard() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER boosts_a_guard BEFORE INSERT OR UPDATE ON public.boosts
  FOR EACH ROW EXECUTE FUNCTION public.boosts_guard();

CREATE FUNCTION public.boosts_after_paid() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.boost_events (boost_id, channel_id, event, details)
    VALUES (NEW.id, NEW.channel_id, 'payment_confirmed',
            jsonb_build_object('amount_cents', NEW.amount_cents, 'paid_amount_cents', NEW.paid_amount_cents,
                               'transaction', NEW.transaction_hash, 'reference', NEW.payment_reference));
  PERFORM public.apply_boost_credits(NEW.channel_id);
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.boosts_after_paid() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER boosts_after_paid AFTER UPDATE OF status ON public.boosts
  FOR EACH ROW WHEN (NEW.status = 'paid' AND OLD.status IN ('pending', 'expired'))
  EXECUTE FUNCTION public.boosts_after_paid();

-- 9. Operations.
-- Called by the server only after it re-read the payment at the gateway.
CREATE FUNCTION public.confirm_boost_payment(_transaction_hash text, _paid_cents integer, _reference text DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b public.boosts%ROWTYPE;
BEGIN
  IF _transaction_hash IS NULL OR length(_transaction_hash) < 4 THEN RETURN 'not_found'; END IF;
  SELECT * INTO b FROM public.boosts WHERE transaction_hash = _transaction_hash FOR UPDATE;
  IF NOT FOUND THEN RETURN 'not_found'; END IF;
  IF b.status NOT IN ('pending', 'expired') THEN RETURN b.status; END IF;
  IF _paid_cents IS DISTINCT FROM b.amount_cents THEN
    INSERT INTO public.boost_events (boost_id, channel_id, event, details)
      VALUES (b.id, b.channel_id, 'amount_mismatch', jsonb_build_object('expected_cents', b.amount_cents, 'paid_cents', _paid_cents));
    RETURN 'amount_mismatch';
  END IF;
  IF _reference IS NOT NULL AND EXISTS (SELECT 1 FROM public.boosts x WHERE x.payment_reference = _reference AND x.id <> b.id) THEN
    INSERT INTO public.boost_events (boost_id, channel_id, event, details)
      VALUES (b.id, b.channel_id, 'reference_reused', jsonb_build_object('reference', _reference));
    RETURN 'reference_reused';
  END IF;
  UPDATE public.boosts SET status = 'paid', paid_amount_cents = _paid_cents, payment_reference = _reference WHERE id = b.id;
  RETURN 'paid';
END $$;
REVOKE ALL ON FUNCTION public.confirm_boost_payment(text, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_boost_payment(text, integer, text) TO service_role;

CREATE FUNCTION public.expire_stale_boost_orders() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  UPDATE public.boosts SET status = 'expired' WHERE status = 'pending' AND created_at < now() - interval '24 hours';
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.expire_stale_boost_orders() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_stale_boost_orders() TO service_role;

-- The owner asks for the money back while the paid days were not used.
CREATE FUNCTION public.request_boost_refund(_boost_id uuid, _reason text DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b public.boosts%ROWTYPE; ch_status text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Não autenticado' USING ERRCODE = '42501'; END IF;
  SELECT * INTO b FROM public.boosts WHERE id = _boost_id AND user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pedido não encontrado' USING ERRCODE = 'P0002'; END IF;
  IF b.status = 'refund_requested' THEN RETURN 'refund_requested'; END IF;
  IF b.status <> 'paid' OR b.activated_at IS NOT NULL THEN
    RAISE EXCEPTION 'Este pedido não pode ser reembolsado por aqui.' USING ERRCODE = 'P0001';
  END IF;
  SELECT status INTO ch_status FROM public.channels WHERE id = b.channel_id;
  IF ch_status = 'approved' THEN
    RAISE EXCEPTION 'Este pedido não pode ser reembolsado por aqui.' USING ERRCODE = 'P0001';
  END IF;
  UPDATE public.boosts SET status = 'refund_requested', refund_requested_at = now(), refund_requested_by = auth.uid(),
    refund_reason = nullif(left(btrim(coalesce(_reason, '')), 500), '') WHERE id = b.id;
  INSERT INTO public.boost_events (boost_id, channel_id, event, actor_id, details)
    VALUES (b.id, b.channel_id, 'refund_requested', auth.uid(), jsonb_build_object('reason', _reason));
  RETURN 'refund_requested';
END $$;
REVOKE ALL ON FUNCTION public.request_boost_refund(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_boost_refund(uuid, text) TO authenticated;

-- The admin records a refund already made by hand in the gateway panel.
CREATE FUNCTION public.register_boost_refund(_boost_id uuid, _amount_cents integer, _reference text, _reason text DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b public.boosts%ROWTYPE; ref text := btrim(coalesce(_reference, '')); remaining timestamptz;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Apenas administradores' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO b FROM public.boosts WHERE id = _boost_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pedido não encontrado' USING ERRCODE = 'P0002'; END IF;
  IF b.status = 'refunded' THEN RAISE EXCEPTION 'Este pedido já foi reembolsado.' USING ERRCODE = 'P0001'; END IF;
  IF b.status NOT IN ('paid', 'refund_requested') THEN
    RAISE EXCEPTION 'Só pedidos pagos podem ser reembolsados.' USING ERRCODE = 'P0001';
  END IF;
  IF _amount_cents IS NULL OR _amount_cents <= 0 OR _amount_cents > b.amount_cents THEN
    RAISE EXCEPTION 'Valor de reembolso inválido.' USING ERRCODE = 'P0001';
  END IF;
  IF length(ref) < 3 THEN RAISE EXCEPTION 'Informe o comprovante ou identificador do reembolso.' USING ERRCODE = 'P0001'; END IF;
  IF EXISTS (SELECT 1 FROM public.boosts x WHERE x.refund_reference = ref) THEN
    RAISE EXCEPTION 'Este comprovante já foi usado em outro reembolso.' USING ERRCODE = 'P0001';
  END IF;
  UPDATE public.boosts SET status = 'refunded', refunded_at = now(), refunded_by = auth.uid(),
    refund_amount_cents = _amount_cents, refund_reference = ref,
    refund_reason = coalesce(nullif(left(btrim(coalesce(_reason, '')), 500), ''), refund_reason)
    WHERE id = b.id;
  IF b.activated_at IS NOT NULL THEN
    -- Days of a refunded order stop counting; other paid orders of the group keep theirs.
    SELECT max(x.expires_at) INTO remaining FROM public.boosts x
      WHERE x.channel_id = b.channel_id AND x.status = 'paid' AND x.activated_at IS NOT NULL;
    UPDATE public.channels SET featured_until = remaining WHERE id = b.channel_id;
  END IF;
  INSERT INTO public.boost_events (boost_id, channel_id, event, actor_id, details)
    VALUES (b.id, b.channel_id, 'refunded', auth.uid(),
            jsonb_build_object('amount_cents', _amount_cents, 'reference', ref, 'reason', _reason));
  RETURN 'refunded';
END $$;
REVOKE ALL ON FUNCTION public.register_boost_refund(uuid, integer, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_boost_refund(uuid, integer, text, text) TO authenticated;

-- 10. Constraints and indexes.
ALTER TABLE public.boosts ADD CONSTRAINT boosts_status_check
  CHECK (status IN ('pending', 'paid', 'refund_requested', 'refunded', 'expired'));
CREATE UNIQUE INDEX boosts_payment_reference_idx ON public.boosts (payment_reference) WHERE payment_reference IS NOT NULL;
CREATE UNIQUE INDEX boosts_refund_reference_idx ON public.boosts (refund_reference) WHERE refund_reference IS NOT NULL;
CREATE INDEX boosts_waiting_idx ON public.boosts (channel_id) WHERE status = 'paid' AND activated_at IS NULL;

-- 11. Existing data. Dates used for SEO stay untouched while these rows are adjusted.
ALTER TABLE public.channels DISABLE TRIGGER channels_updated_at;
ALTER TABLE public.boosts DISABLE TRIGGER boosts_set_updated_at;

-- Undated highlights without a paid order are the editorial ones.
UPDATE public.channels c SET is_editorial = true
  WHERE c.is_featured AND c.featured_until IS NULL AND c.status = 'approved'
    AND NOT EXISTS (SELECT 1 FROM public.boosts b WHERE b.channel_id = c.id AND b.status = 'paid');

-- Paid orders of groups still waiting for approval become credits that start on approval.
UPDATE public.boosts b SET activated_at = NULL, starts_at = NULL, expires_at = NULL
  FROM public.channels c
  WHERE c.id = b.channel_id AND b.status = 'paid' AND c.status <> 'approved';
UPDATE public.channels c SET featured_until = NULL
  WHERE c.status <> 'approved' AND c.featured_until IS NOT NULL;

-- Paid orders already running keep their dates.
UPDATE public.boosts b SET activated_at = b.paid_at,
    starts_at = b.expires_at - make_interval(days => b.days), paid_amount_cents = b.amount_cents
  FROM public.channels c
  WHERE c.id = b.channel_id AND b.status = 'paid' AND c.status = 'approved' AND b.expires_at IS NOT NULL;

-- Recompute the derived flag everywhere (clears expired highlights, keeps the groups listed).
UPDATE public.channels SET is_featured = is_featured WHERE is_featured OR featured_until IS NOT NULL OR is_editorial;

-- Groups that went live through a payment and were never approved by an admin.
INSERT INTO public.channel_reviews (channel_id, reason)
  SELECT c.id, 'Publicado por pagamento, sem análise'
  FROM public.channels c
  WHERE c.status = 'approved'
    AND EXISTS (SELECT 1 FROM public.boosts b WHERE b.channel_id = c.id AND b.status = 'paid')
    AND NOT EXISTS (SELECT 1 FROM public.moderation_logs m WHERE m.channel_id = c.id AND m.action = 'approved');

-- Unpaid orders older than a day.
UPDATE public.boosts SET status = 'expired' WHERE status = 'pending' AND created_at < now() - interval '24 hours';

ALTER TABLE public.channels ENABLE TRIGGER channels_updated_at;
ALTER TABLE public.boosts ENABLE TRIGGER boosts_set_updated_at;
