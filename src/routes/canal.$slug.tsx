import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AgeGate } from "@/components/AgeGate";
import { ArrowLeft, ExternalLink, Eye, ThumbsUp, ThumbsDown, Megaphone, Users, Calendar } from "lucide-react";

export const Route = createFileRoute("/canal/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug.replace(/-/g, " ")} — Canal Telegram | CanaisTelegram` },
      { name: "description", content: `Acesse o canal ${params.slug} no Telegram. Detalhes, estatísticas e link direto.` },
    ],
  }),
  component: CanalPage,
});

function CanalPage() {
  const { slug } = Route.useParams();
  const queryClient = useQueryClient();
  const { data: c, isLoading } = useQuery({
    queryKey: ["channel", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("channels")
        .select("*, category:categories(name,slug,is_adult)")
        .eq("slug", slug)
        .eq("status", "approved")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const voteKey = `voted:${slug}`;
  const viewKey = `viewed:${slug}`;
  const [voted, setVoted] = useState<"up" | "down" | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setVoted((localStorage.getItem(voteKey) as "up" | "down" | null) ?? null);
    if (!c) return;
    if (sessionStorage.getItem(viewKey)) return;
    sessionStorage.setItem(viewKey, "1");
    supabase.rpc("increment_channel_views", { _slug: slug }).then(() => {
      queryClient.setQueryData(["channel", slug], (old: any) => old ? { ...old, views: (old.views ?? 0) + 1 } : old);
    });
  }, [c, slug, queryClient, viewKey, voteKey]);

  const handleVote = async (up: boolean) => {
    if (voted) {
      toast.info("Você já votou neste canal.");
      return;
    }
    const { error } = await supabase.rpc("vote_channel", { _slug: slug, _up: up });
    if (error) {
      toast.error("Não foi possível registrar seu voto.");
      return;
    }
    localStorage.setItem(voteKey, up ? "up" : "down");
    setVoted(up ? "up" : "down");
    queryClient.setQueryData(["channel", slug], (old: any) =>
      old ? { ...old, votes_up: old.votes_up + (up ? 1 : 0), votes_down: old.votes_down + (up ? 0 : 1) } : old
    );
    toast.success("Voto registrado. Obrigado!");
  };

  if (isLoading) return <div className="mx-auto max-w-4xl px-4 py-20 text-center text-muted-foreground">Carregando...</div>;
  if (!c) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold">Canal não encontrado</h1>
        <Link to="/" className="mt-4 inline-block text-primary hover:underline">Voltar à home</Link>
      </div>
    );
  }

  const initial = c.title.charAt(0).toUpperCase();
  const date = new Date(c.created_at).toLocaleDateString("pt-BR");

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      {c.is_adult && <AgeGate />}
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Voltar
      </Link>

      <div className="mt-6 overflow-hidden rounded-3xl border border-border bg-gradient-card shadow-elevated">
        <div className="bg-gradient-hero p-8 text-primary-foreground">
          <div className="flex items-start gap-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-background/20 font-display text-3xl font-bold backdrop-blur">
              {c.image_url ? <img src={c.image_url} alt={c.title} className="h-full w-full rounded-2xl object-cover" /> : initial}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-3xl font-bold">{c.title}</h1>
                {c.is_adult && <span className="rounded-md bg-adult px-2 py-1 text-xs font-bold text-adult-foreground">+18</span>}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-primary-foreground/90">
                <span className="inline-flex items-center gap-1">
                  {c.type === "group" ? <Users className="h-4 w-4" /> : <Megaphone className="h-4 w-4" />}
                  {c.type === "group" ? "Grupo" : "Canal"}
                </span>
                {c.category && (
                  <Link to="/categoria/$slug" params={{ slug: c.category.slug }} className="rounded-full bg-background/20 px-3 py-0.5 backdrop-blur hover:bg-background/30">
                    {c.category.name}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="p-8">
          <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">Sobre</h2>
          <p className="mt-2 whitespace-pre-line text-base leading-relaxed">{c.description}</p>

          <div className="mt-8 grid grid-cols-3 gap-3 border-y border-border py-5">
            <Stat icon={<ThumbsUp className="h-4 w-4" />} label="Votos" value={c.votes_up} />
            <Stat icon={<Eye className="h-4 w-4" />} label="Visitas" value={c.views} />
            <Stat icon={<Calendar className="h-4 w-4" />} label="Cadastrado" value={date} />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => handleVote(true)}
              disabled={!!voted}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition disabled:opacity-60 ${voted === "up" ? "border-success bg-success/10 text-success" : "border-border hover:bg-secondary"}`}
            >
              <ThumbsUp className="h-4 w-4" /> Curtir ({c.votes_up})
            </button>
            <button
              onClick={() => handleVote(false)}
              disabled={!!voted}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition disabled:opacity-60 ${voted === "down" ? "border-destructive bg-destructive/10 text-destructive" : "border-border hover:bg-secondary"}`}
            >
              <ThumbsDown className="h-4 w-4" /> Não gostei ({c.votes_down ?? 0})
            </button>
          </div>

          <a
            href={c.telegram_url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-hero px-6 py-4 text-base font-semibold text-primary-foreground shadow-glow transition hover:opacity-95 sm:w-auto"
          >
            Entrar no {c.type === "group" ? "grupo" : "canal"} <ExternalLink className="h-4 w-4" />
          </a>
          <p className="mt-3 text-xs text-muted-foreground">Você será redirecionado para o Telegram em um nova aba.</p>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number | string }) {
  return (
    <div className="text-center">
      <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">{icon} {label}</div>
      <p className="mt-1 font-display text-lg font-bold">{typeof value === "number" ? value.toLocaleString("pt-BR") : value}</p>
    </div>
  );
}
