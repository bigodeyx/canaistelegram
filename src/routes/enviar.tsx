import { QRCodeSVG } from "qrcode.react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Send, CheckCircle2, AlertTriangle, LogIn, Upload, X, Zap, Clock, Copy, Loader2 } from "lucide-react";
import { createBoostCheckout, checkBoostStatus } from "@/lib/boost.functions";
import { optimizeChannelUpload } from "@/lib/optimize-channel-upload";

export const Route = createFileRoute("/enviar")({
  head: () => ({
    meta: [
      { title: "Cadastrar Canal ou Grupo do Telegram — CanaisTelegram" },
      { name: "description", content: "Cadastre seu canal ou grupo do Telegram gratuitamente em menos de 1 minuto. Aprovação rápida e visibilidade garantida." },
      { property: "og:title", content: "Cadastrar Canal ou Grupo — CanaisTelegram" },
      { property: "og:description", content: "Cadastre gratuitamente seu canal ou grupo do Telegram." },
      { property: "og:url", content: "https://telegruposbrasil.com/enviar" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "canonical", href: "https://telegruposbrasil.com/enviar" },
    ],
  }),

  component: EnviarPage,
});

const schema = z.object({
  title: z.string().trim().min(3, "Título deve ter pelo menos 3 caracteres").max(80),
  description: z.string().trim().min(20, "Descrição muito curta (mín. 20)").max(300),
  telegram_url: z
    .string()
    .trim()
    .url("URL inválida")
    .regex(/^https?:\/\//i, "O link deve começar com https://"),
  type: z.enum(["channel", "group"]),
  category_id: z.string().uuid("Selecione uma categoria"),
  is_adult: z.boolean(),
  submitter_email: z.string().trim().email("Email inválido").max(120).optional().or(z.literal("")),
});

function slugify(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "canal";
}

function EnviarPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newChannelId, setNewChannelId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "", description: "", telegram_url: "",
    type: "channel" as "channel" | "group",
    category_id: "", is_adult: false, submitter_email: "",
  });

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Imagem muito grande (máx. 2MB)");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      toast.error("Formato inválido. Use JPG, PNG, WEBP ou GIF.");
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  const { data: cats } = useQuery({
    queryKey: ["categories-form"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast.error("Você precisa estar logado para cadastrar");
      navigate({ to: "/login" });
      return;
    }
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Dados inválidos");
      return;
    }
    setSubmitting(true);
    const cat = cats?.find((c) => c.id === parsed.data.category_id);
    const slug = `${slugify(parsed.data.title)}-${Math.random().toString(36).slice(2, 6)}`;

    let imageUrl: string | null = null;
    if (imageFile) {
      const uploadFile = await optimizeChannelUpload(imageFile);
      const ext = uploadFile.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${user.id}/${slug}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("channel-images")
        .upload(path, uploadFile, { upsert: true, contentType: uploadFile.type });
      if (upErr) {
        setSubmitting(false);
        toast.error("Erro ao enviar imagem. Tente novamente.");
        return;
      }
      const { data: pub } = supabase.storage.from("channel-images").getPublicUrl(path);
      imageUrl = pub.publicUrl;
    }

    const { data: inserted, error } = await supabase.from("channels").insert({
      slug,
      title: parsed.data.title,
      description: parsed.data.description,
      telegram_url: parsed.data.telegram_url,
      type: parsed.data.type,
      category_id: parsed.data.category_id,
      is_adult: cat?.is_adult || parsed.data.is_adult,
      submitter_email: parsed.data.submitter_email || user.email || null,
      user_id: user.id,
      image_url: imageUrl,
      status: "pending",
    }).select("id").single();
    setSubmitting(false);
    if (error) {
      toast.error("Erro ao enviar. Tente novamente.");
      return;
    }
    setNewChannelId(inserted?.id ?? null);
  }

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <LogIn className="h-8 w-8" />
        </div>
        <h1 className="mt-6 font-display text-3xl font-bold">Entre para cadastrar</h1>
        <p className="mt-3 text-muted-foreground">
          Crie uma conta gratuita para cadastrar canais e grupos. Assim você pode acompanhar o status de aprovação e gerenciar suas submissões a qualquer momento no seu perfil.
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/login" className="rounded-xl bg-gradient-hero px-6 py-3 text-sm font-semibold text-primary-foreground">
            Entrar ou criar conta
          </Link>
          <Link to="/" className="rounded-xl border border-border px-6 py-3 text-sm font-semibold">
            Voltar ao início
          </Link>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-success text-success-foreground">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="mt-6 font-display text-3xl font-bold">Cadastro enviado!</h1>
        <p className="mt-3 text-muted-foreground">Seu canal entrou na fila de moderação. Revisamos novos cadastros em até 24h e enviamos uma notificação por email.</p>
        <button onClick={() => navigate({ to: "/" })} className="mt-6 rounded-xl bg-gradient-hero px-6 py-3 text-sm font-semibold text-primary-foreground">Voltar ao início</button>
      </div>
    );
  }

  if (newChannelId) {
    return (
      <ActivationChoice
        channelId={newChannelId}
        onFree={() => setSubmitted(true)}
        onPaid={() => navigate({ to: "/perfil" })}
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
          <Send className="h-3.5 w-3.5" /> 100% gratuito
        </span>
        <h1 className="mt-4 font-display text-4xl font-bold sm:text-5xl">Cadastre seu canal ou grupo</h1>
        <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
          Tem um canal ou grupo no Telegram? Cadastre em menos de 1 minuto e alcance milhares de novos membros. Aprovação em até 24h.
        </p>
      </div>

      <form onSubmit={onSubmit} className="mt-10 space-y-5 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <Field label="Tipo">
          <div className="grid grid-cols-2 gap-2">
            {(["channel", "group"] as const).map((t) => (
              <button
                key={t} type="button"
                onClick={() => setForm({ ...form, type: t })}
                className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${form.type === t ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-secondary"}`}
              >
                {t === "channel" ? "📢 Canal" : "👥 Grupo"}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Título" required>
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={80} className="input" placeholder="Ex: Tech Brasil" />
        </Field>

        <Field label="Imagem do canal" hint="Opcional — JPG, PNG, WEBP ou GIF (máx. 2MB)">
          {imagePreview ? (
            <div className="relative inline-block">
              <img src={imagePreview} alt="Pré-visualização do canal" className="h-32 w-32 rounded-xl object-cover border border-border" />
              <button
                type="button"
                onClick={() => { setImageFile(null); setImagePreview(null); }}
                className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-md hover:opacity-90"
                aria-label="Remover imagem"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-background py-6 text-sm text-muted-foreground transition hover:border-primary hover:bg-primary/5">
              <Upload className="h-6 w-6" />
              <span>Clique para enviar uma imagem</span>
              <span className="text-xs">Se não enviar, exibimos o ícone do Telegram</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleImageChange} className="hidden" />
            </label>
          )}
        </Field>

        <Field label="Link" required hint="Link do Telegram (t.me/...) ou qualquer outro link https://">
          <input value={form.telegram_url} onChange={(e) => setForm({ ...form, telegram_url: e.target.value })} className="input" placeholder="https://t.me/seucanal ou https://seusite.com/pagina" />
        </Field>

        <Field label="Categoria" required htmlFor="category">
          <select id="category" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="input">
            <option value="">Selecione...</option>
            <optgroup label="Categorias gerais">
              {(cats || []).filter((c) => !c.is_adult).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </optgroup>
            <optgroup label="+18 Adulto">
              {(cats || []).filter((c) => c.is_adult).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </optgroup>
          </select>
        </Field>


        <Field label="Descrição" required hint={`${form.description.length}/300 caracteres`}>
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={300} rows={4} className="input resize-none" placeholder="Descreva o que as pessoas vão encontrar no seu canal..." />
        </Field>

        <Field label="Email para contato" hint="Não será exibido publicamente">
          <input type="email" value={form.submitter_email} onChange={(e) => setForm({ ...form, submitter_email: e.target.value })} maxLength={120} className="input" placeholder="seu@email.com" />
        </Field>

        <div className="flex items-start gap-3 rounded-xl border border-adult/30 bg-adult/5 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-adult" />
          <div className="text-sm">
            <p className="font-medium text-foreground">Regras importantes</p>
            <p className="mt-1 text-muted-foreground">Não aceitamos conteúdo ilegal, golpes, pirataria, spam ou material envolvendo menores. Conteúdo adulto deve ser cadastrado obrigatoriamente em uma categoria <strong>+18</strong>.</p>
          </div>
        </div>

        <button disabled={submitting} type="submit" className="w-full rounded-xl bg-gradient-hero px-6 py-4 text-base font-semibold text-primary-foreground shadow-glow transition hover:opacity-95 disabled:opacity-50">
          {submitting ? "Enviando..." : "Enviar para aprovação"}
        </button>
      </form>

      <style>{`
        .input { width: 100%; border-radius: 0.75rem; border: 1px solid var(--color-border); background: var(--color-background); padding: 0.75rem 0.875rem; font-size: 0.875rem; outline: none; transition: border-color .15s, box-shadow .15s; }
        .input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-primary) 20%, transparent); }
      `}</style>
    </div>
  );
}

type PixState = {
  boostId: string;
  pixCode: string | null;
  pixQrCode: string | null;
  amountCents: number;
};

function ActivationChoice({ channelId, onFree, onPaid }: { channelId: string; onFree: () => void; onPaid: () => void }) {
  const [step, setStep] = useState<"choice" | "form" | "pix">("choice");
  const [customer, setCustomer] = useState({ name: "", email: "", document: "", phone: "" });
  const [pix, setPix] = useState<PixState | null>(null);
  const [loading, setLoading] = useState(false);
  const [paid, setPaid] = useState(false);

  async function startCheckout(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await createBoostCheckout({
        data: { channelId, ...customer },
      });
      setPix({
        boostId: result.boostId,
        pixCode: result.pixCode,
        pixQrCode: result.pixQrCode,
        amountCents: result.amountCents,
      });
      setStep("pix");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível gerar o Pix. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  // Poll payment status while the Pix screen is open.
  useEffect(() => {
    if (step !== "pix" || !pix || paid) return;
    const timer = setInterval(async () => {
      try {
        const res = await checkBoostStatus({ data: { boostId: pix.boostId } });
        if (res.status === "paid") {
          clearInterval(timer);
          setPaid(true);
          toast.success(res.live
            ? "Pagamento confirmado! Seu destaque já está ativo."
            : "Pagamento confirmado! Os 30 dias de destaque começam quando a moderação aprovar.");
          setTimeout(onPaid, 1500);
        }
      } catch {
        /* tenta de novo no próximo ciclo */
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [step, pix, paid, onPaid]);

  if (step === "pix" && pix) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-bold">Pague com Pix para garantir o destaque</h1>
        <p className="mt-2 text-muted-foreground">
          O pagamento garante 30 dias de destaque, que começam a contar quando a moderação aprovar seu cadastro. Se ele for reprovado, você pode corrigir e reenviar ou pedir reembolso.
        </p>
        <div className="mt-8 rounded-3xl border border-border bg-card p-6">
          <p className="text-2xl font-bold text-primary">R$ {(pix.amountCents / 100).toFixed(2).replace(".", ",")}</p>
          {pix.pixQrCode && (pix.pixQrCode.startsWith("data:") || pix.pixQrCode.startsWith("http")) ? (
            <img src={pix.pixQrCode} alt="QR Code Pix" className="mx-auto mt-4 h-56 w-56 rounded-xl border border-border" />
          ) : pix.pixCode && (
            <div className="mx-auto mt-4 w-fit rounded-xl border border-border p-3" style={{ background: "#fff" }}><QRCodeSVG value={pix.pixCode} size={208} aria-label="QR Code Pix" /></div>
          )}
          {pix.pixCode && (
            <button
              type="button"
              onClick={() => { navigator.clipboard.writeText(pix.pixCode!); toast.success("Código Pix copiado!"); }}
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-secondary"
            >
              <Copy className="h-4 w-4" /> Copiar código Pix
            </button>
          )}
          <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Aguardando confirmação do pagamento...
          </p>
        </div>
        <button onClick={onFree} className="mt-6 text-sm text-muted-foreground underline underline-offset-4">
          Continuar sem destaque
        </button>
      </div>
    );
  }

  if (step === "form") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Zap className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold">30 dias de destaque</h1>
          <p className="mt-2 text-muted-foreground">Preencha seus dados para gerar o Pix de R$ 9,90.</p>
        </div>
        <form onSubmit={startCheckout} className="mt-8 space-y-4 rounded-3xl border border-border bg-card p-6 sm:p-8">
          <Field label="Nome completo" required>
            <input value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} required minLength={3} maxLength={120} className="input" placeholder="Seu nome" />
          </Field>
          <Field label="Email" required>
            <input type="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} required maxLength={200} className="input" placeholder="seu@email.com" />
          </Field>
          <Field label="CPF" required hint="Somente números">
            <input value={customer.document} onChange={(e) => setCustomer({ ...customer, document: e.target.value })} required minLength={11} maxLength={20} className="input" placeholder="00000000000" />
          </Field>
          <Field label="Telefone / WhatsApp" required hint="Com DDD">
            <input value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} required minLength={10} maxLength={20} className="input" placeholder="11999999999" />
          </Field>
          <button disabled={loading} type="submit" className="w-full rounded-xl bg-gradient-hero px-6 py-4 text-base font-semibold text-primary-foreground shadow-glow transition hover:opacity-95 disabled:opacity-50">
            {loading ? "Gerando Pix..." : "Gerar Pix de R$ 9,90"}
          </button>
          <button type="button" onClick={() => setStep("choice")} className="w-full text-sm text-muted-foreground underline underline-offset-4">
            Voltar
          </button>
        </form>
        <style>{`
          .input { width: 100%; border-radius: 0.75rem; border: 1px solid var(--color-border); background: var(--color-background); padding: 0.75rem 0.875rem; font-size: 0.875rem; outline: none; transition: border-color .15s, box-shadow .15s; }
          .input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-primary) 20%, transparent); }
        `}</style>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-success text-success-foreground">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h1 className="mt-6 font-display text-3xl font-bold sm:text-4xl">Cadastro enviado!</h1>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">
          Seu cadastro passa por análise antes de ir ao ar. Quer garantir destaque?
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <button
          onClick={() => setStep("form")}
          className="group rounded-3xl border-2 border-primary bg-primary/5 p-6 text-left transition hover:bg-primary/10"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Zap className="h-5 w-5" />
          </div>
          <p className="mt-4 font-display text-lg font-bold">Destaque pago</p>
          <p className="mt-1 text-3xl font-bold text-primary">R$ 9,90</p>
          <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
            <li>✓ 30 dias em destaque na home</li>
            <li>✓ Os 30 dias começam na aprovação</li>
            <li>✓ Reprovado? Corrija e reenvie ou peça reembolso</li>
            <li>✓ Pagamento via Pix</li>
          </ul>
          <span className="mt-5 block rounded-xl bg-gradient-hero px-4 py-3 text-center text-sm font-semibold text-primary-foreground">
            Garantir destaque com Pix
          </span>
        </button>

        <button
          onClick={onFree}
          className="rounded-3xl border border-border bg-card p-6 text-left transition hover:bg-secondary"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-foreground">
            <Clock className="h-5 w-5" />
          </div>
          <p className="mt-4 font-display text-lg font-bold">Aguardar moderação</p>
          <p className="mt-1 text-3xl font-bold">Grátis</p>
          <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
            <li>✓ Revisão em até 24 horas</li>
            <li>✓ Sem custo nenhum</li>
            <li>· Entra na fila de aprovação</li>
          </ul>
          <span className="mt-5 block rounded-xl border border-border px-4 py-3 text-center text-sm font-semibold">
            Continuar grátis
          </span>
        </button>
      </div>
    </div>
  );
}

function Field({ label, hint, required, htmlFor, children }: { label: string; hint?: string; required?: boolean; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 flex items-center justify-between text-sm font-medium">
        <span>{label} {required && <span className="text-destructive">*</span>}</span>
        {hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

