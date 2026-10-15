import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Send, CheckCircle2, AlertTriangle, LogIn, Upload, X, Zap, Clock, Copy, Loader2 } from "lucide-react";
import { createBoostCheckout, checkBoostStatus } from "@/lib/boost.functions";

export const Route = createFileRoute("/enviar")({
  head: () => ({
    meta: [
      { title: "Cadastrar Canal ou Grupo do Telegram — CanaisTelegram" },
      { name: "description", content: "Cadastre seu canal ou grupo do Telegram gratuitamente em menos de 1 minuto. Aprovação rápida e visibilidade garantida." },
      { property: "og:title", content: "Cadastrar Canal ou Grupo — CanaisTelegram" },
      { property: "og:description", content: "Cadastre gratuitamente seu canal ou grupo do Telegram." },
      { property: "og:url", content: "https://www.canaistelegram.online/enviar" },
      { property: "og:type", content: "website" },
    ],
    links: [
      { rel: "canonical", href: "https://www.canaistelegram.online/enviar" },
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
      toast.error(parsed.error.errors[0]?.message || "Dados inválidos");
      return;
    }
    setSubmitting(true);
    const cat = cats?.find((c) => c.id === parsed.data.category_id);
    const slug = `${slugify(parsed.data.title)}-${Math.random().toString(36).slice(2, 6)}`;

    let imageUrl: string | null = null;
    if (imageFile) {
      const ext = imageFile.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${user.id}/${slug}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("channel-images")
        .upload(path, imageFile, { upsert: true, contentType: imageFile.type });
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

