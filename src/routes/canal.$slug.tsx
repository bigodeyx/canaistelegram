import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AgeGate } from "@/components/AgeGate";
import { RouteLoadError } from "@/components/RouteLoadError";
import { ChannelCard } from "@/components/ChannelCard";
import { ArticleFAQ } from "@/components/blog/ArticleFAQ";
import { buildChannelFaqs, buildChannelMetaDescription, faqJsonLd } from "@/lib/channel-seo";
import { trackTelegramJoinConversion } from "@/lib/analytics";

import { ArrowLeft, ExternalLink, Eye, ThumbsUp, ThumbsDown, Megaphone, Users, Calendar } from "lucide-react";

// Only public columns: this result is serialized into the page HTML.
const channelQuery = (slug: string) => queryOptions({
  queryKey: ["channel", slug],
  staleTime: 60_000,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("channels")
      .select("slug,title,description,image_url,type,is_adult,telegram_url,votes_up,votes_down,views,created_at,category_id,category:categories(name,slug,is_adult)")
      .eq("slug", slug)
      .eq("status", "approved")
      .maybeSingle();
    if (error) throw error;
    return data;
  },
});

const relatedQuery = (slug: string, categoryId: string | null) => queryOptions({
  queryKey: ["related-channels", slug, categoryId],
  staleTime: 60_000,
  queryFn: async () => {
    if (!categoryId) return [];
    const { data, error } = await supabase
      .from("channels")
      .select("slug,title,image_url,is_adult,type,votes_up,views,category:categories(name,slug)")
      .eq("status", "approved")
      .eq("category_id", categoryId)
      .neq("slug", slug)
      .order("votes_up", { ascending: false })
      .limit(6);
    if (error) throw error;
    return data ?? [];
  },
});

export const Route = createFileRoute("/canal/$slug")({
  loader: async ({ params, context }) => {
    const channel = await context.queryClient.ensureQueryData(channelQuery(params.slug));
    await context.queryClient.ensureQueryData(relatedQuery(params.slug, channel?.category_id ?? null));
    return { channel };
  },
  head: ({ loaderData, params }) => {
    // The loader failed (temporary error): the page answers 500, so it must not
    // claim the group does not exist or ask search engines to drop it.
    if (!loaderData) {
      return { meta: [{ title: "Página temporariamente indisponível | CanaisTelegram" }] };
    }
    const c = loaderData.channel;
    const baseUrl = "https://telegruposbrasil.com";
    const url = `${baseUrl}/canal/${params.slug}`;
    if (!c) {
      return {
        meta: [
          { title: "Canal não encontrado | CanaisTelegram" },
          { name: "robots", content: "noindex,follow" },
        ],
      };
    }
    const typeLabel = c.type === "group" ? "Grupo" : "Canal";
    const cat = (c.category as { name: string } | null)?.name;
    const title = `${c.title} — ${typeLabel} Telegram${cat ? ` de ${cat}` : ""} | CanaisTelegram`;
    const desc = buildChannelMetaDescription({
      title: c.title,
      description: c.description,
      categoryName: cat ?? null,
      type: c.type,
      isAdult: !!c.is_adult,
    });
    const faqs = buildChannelFaqs({
      title: c.title,
      categoryName: cat ?? null,
      type: c.type,
      isAdult: !!c.is_adult,
    });
    const img = c.image_url || `${baseUrl}/og-default.png`;
    const meta: Array<Record<string, string>> = [
      { title },
      { name: "description", content: desc },
      { name: "robots", content: "index,follow,max-image-preview:large" },
      ...(c.is_adult ? [{ name: "rating", content: "adult" }] : []),
      { name: "keywords", content: [c.title, typeLabel, "Telegram", cat, "grupo telegram", "canal telegram"].filter(Boolean).join(", ") },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: "article" },
      { property: "og:url", content: url },
      { property: "og:image", content: img },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: desc },
      { name: "twitter:image", content: img },
    ];
    return {
      meta,
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: c.title,
            description: desc,
            url,
            image: img,
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify(faqJsonLd(faqs)),
        },
      ],
    };
  },
  component: CanalPage,
  errorComponent: RouteLoadError,
});

function CanalPage() {
  const { slug } = Route.useParams();
  const queryClient = useQueryClient();
  const { data: c } = useSuspenseQuery(channelQuery(slug));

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

  if (!c) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold">Canal não encontrado</h1>
        <Link to="/" className="mt-4 inline-block text-primary hover:underline">Voltar à home</Link>
      </div>
    );
  }

  // By code point: half an emoji renders differently on the server and in the browser.
  const initial = (Array.from(c.title)[0] ?? "").toUpperCase();
  // Fixed time zone so the server and the browser print the same day.
  const date = new Date(c.created_at).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const telegramUrl = c.telegram_url.replace(
    /^https?:\/\/t\.me\//i,
    "https://telegram.dog/",
  );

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
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer nofollow"
            data-channel-slug={slug}
            onClick={() =>
              trackTelegramJoinConversion({
                slug,
                type: c.type,
                category: c.category?.name ?? null,
              })
            }
            className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-hero px-6 py-4 text-base font-semibold text-primary-foreground shadow-glow transition hover:opacity-95 sm:w-auto"
          >
            Entrar no {c.type === "group" ? "grupo" : "canal"} <ExternalLink className="h-4 w-4" />
          </a>
          <p className="mt-3 text-xs text-muted-foreground">Você será redirecionado para o Telegram em um nova aba.</p>
        </div>
      </div>

      <RelatedAndSEO slug={slug} categoryId={c.category_id} type={c.type} title={c.title} categoryName={c.category?.name ?? null} categorySlug={c.category?.slug ?? null} isAdult={!!c.is_adult} />
    </div>
  );
}

function RelatedAndSEO({ slug, categoryId, type, title, categoryName, categorySlug, isAdult }: { slug: string; categoryId: string | null; type: string; title: string; categoryName: string | null; categorySlug: string | null; isAdult: boolean }) {
  const { data: related } = useSuspenseQuery(relatedQuery(slug, categoryId));

  const typeLabel = type === "group" ? "grupo" : "canal";
  return (
    <>
      <section className="mt-12 rounded-2xl border border-border bg-secondary/20 p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold">Sobre este {typeLabel} do Telegram</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          <strong className="text-foreground">{title}</strong> é um {typeLabel} do Telegram{categoryName ? <> da categoria <Link to="/categoria/$slug" params={{ slug: categorySlug! }} className="text-primary hover:underline">{categoryName}</Link></> : null} listado no CanaisTelegram, o maior diretório brasileiro de canais e grupos do Telegram. Todos os {typeLabel}s cadastrados passam por moderação manual antes de aparecer no site.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Para entrar, basta clicar no botão acima — você será levado ao Telegram e poderá acompanhar as publicações em tempo real, sem precisar criar conta em nosso site. Se preferir, explore também outros {typeLabel}s parecidos abaixo{isAdult ? " ou veja a lista completa de canais +18" : ""}.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          {categorySlug && (
            <Link to="/categoria/$slug" params={{ slug: categorySlug }} className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">
              Ver mais em {categoryName}
            </Link>
          )}
          <Link to="/categorias" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">Todas as categorias</Link>
          {isAdult ? (
            <Link to="/telegram-vazados" className="rounded-full border border-adult/40 bg-adult/10 px-3 py-1 text-adult hover:border-adult/70">Canais +18</Link>
          ) : (
            <Link to="/grupos" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">Grupos populares</Link>
          )}
          <Link to="/canais" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">Todos os canais</Link>
        </div>
      </section>

      <ArticleFAQ faqs={buildChannelFaqs({ title, categoryName, type, isAdult })} />

      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-xl font-bold">
            {categoryName ? `Mais ${typeLabel}s de ${categoryName}` : `Outros ${typeLabel}s`}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => <ChannelCard key={r.slug} c={r as never} />)}
          </div>
        </section>
      )}
    </>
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
