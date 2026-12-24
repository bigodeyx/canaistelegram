import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PUBLIC_CHANNEL_CARD_SELECT } from "@/lib/public-channel-fields";
import { highlightFilter } from "@/lib/highlight";
import { ChannelCard } from "@/components/ChannelCard";
import { CategoryCard } from "@/components/CategoryCard";
import { Skeleton } from "@/components/ui/skeleton";
import { LANDINGS } from "@/lib/landings";
import { Search, Sparkles, TrendingUp, Clock, ArrowRight, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { directoryStats } from "@/lib/directory-stats";
import { loadDirectoryCounts, sumDirectoryViews } from "@/lib/directory-counts";
import { loadHomepageSnapshot, type HomepageSnapshot } from "@/lib/homepage-snapshot";

// PostgREST infers the joined category as non-null from its foreign key, but
// RLS may hide a joined row; preserve the actual nullable response contract.
type HomeCard = Omit<HomepageSnapshot["featured"][number], "status" | "is_adult"> & {
  status: string;
  is_adult: boolean;
};

const catsQuery = () => queryOptions({
    queryKey: ["categories"],
    retry: 1,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
const featuredQuery = () => queryOptions({
    queryKey: ["featured"],
    retry: 1,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<HomeCard[]> => {
      const { data, error } = await supabase
        .from("channels")
        .select(PUBLIC_CHANNEL_CARD_SELECT)
        .eq("status", "approved")
        .eq("is_adult", false)
        .or(highlightFilter())
        .order("featured_until", { ascending: false, nullsFirst: false })
        .order("votes_up", { ascending: false })
        .limit(6);
      if (error) throw error;
      return data;
    },
  });
const popularQuery = () => queryOptions({
    queryKey: ["popular"],
    retry: 1,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<HomeCard[]> => {
      const { data, error } = await supabase
        .from("channels")
        .select(PUBLIC_CHANNEL_CARD_SELECT)
        .eq("status", "approved")
        .eq("is_adult", false)
        .order("votes_up", { ascending: false })
        .order("views", { ascending: false })
        .order("title", { ascending: true })
        .limit(8);
      if (error) throw error;
      return data;
    },
  });
const recentQuery = () => queryOptions({
    queryKey: ["recent"],
    retry: 1,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<HomeCard[]> => {
      const { data, error } = await supabase
        .from("channels")
        .select(PUBLIC_CHANNEL_CARD_SELECT)
        .eq("status", "approved")
        .eq("is_adult", false)
        .order("created_at", { ascending: false })
        .order("votes_up", { ascending: false })
        .limit(8);
      if (error) throw error;
      return data;
    },
  });

const countsQuery = () => queryOptions({
    queryKey: ["counts", "with-views"],
    retry: 1,
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    queryFn: async () => {
      return loadDirectoryCounts(
        () => supabase.rpc("get_approved_directory_stats"),
        async () => {
          // Compatible with a deployment where the additive RPC migration is not live yet.
          const [channelRes, groupRes, views] = await Promise.all([
            supabase.from("channels").select("id", { count: "exact", head: true }).eq("status", "approved").eq("type", "channel"),
            supabase.from("channels").select("id", { count: "exact", head: true }).eq("status", "approved").eq("type", "group"),
            sumDirectoryViews(async (from, to) => {
              const { data, error } = await supabase.from("channels")
                .select("views").eq("status", "approved").order("id", { ascending: true }).range(from, to);
              if (error) throw error;
              return data ?? [];
            }),
          ]);
          if (channelRes.error) throw channelRes.error;
          if (groupRes.error) throw groupRes.error;
          return { channels: channelRes.count ?? 0, groups: groupRes.count ?? 0, views };
        },
      );
    },
  });

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    const qc = context.queryClient;
    const queries = [catsQuery(), featuredQuery(), popularQuery(), recentQuery(), countsQuery()] as const;
    if (queries.every((q) => {
      const state = qc.getQueryState(q.queryKey);
      return state?.status === "success" && !state.isInvalidated && Date.now() - state.dataUpdatedAt < 5 * 60_000;
    })) return;
    const snapshot = await loadHomepageSnapshot(() => supabase.rpc("get_public_homepage_snapshot"));
    if (snapshot) {
      qc.setQueryData(catsQuery().queryKey, snapshot.categories);
      qc.setQueryData(featuredQuery().queryKey, snapshot.featured);
      qc.setQueryData(popularQuery().queryKey, snapshot.popular);
      qc.setQueryData(recentQuery().queryKey, snapshot.recent);
      qc.setQueryData(countsQuery().queryKey, snapshot.counts);
      return;
    }
    // Rollout compatibility until the additive migration is installed.
    await Promise.all([
      qc.prefetchQuery(catsQuery()),
      qc.prefetchQuery(featuredQuery()),
      qc.prefetchQuery(popularQuery()),
      qc.prefetchQuery(recentQuery()),
      qc.prefetchQuery(countsQuery()),
    ]);
  },
  head: () => ({
    meta: [
      { title: "Grupos Telegram Brasil | Links de Grupos e Canais do Telegram" },
      { name: "description", content: "Encontre os melhores grupos do Telegram e canais do Telegram do Brasil. Links de grupos por categoria: notícias, ofertas, memes, futebol, cripto e jogos. Entre em 1 clique." },
      { name: "keywords", content: "grupos telegram, grupo telegram, telegram grupos, canais telegram, canal telegram, como achar grupos no telegram, como encontrar grupos no telegram, como entrar em grupos no telegram, grupos telegram brasil, diretório telegram, telegram +18" },
      { property: "og:title", content: "Grupos Telegram Brasil | Links de Grupos e Canais do Telegram" },
      { property: "og:description", content: "Encontre grupos e canais do Telegram por categoria. Compare comunidades e abra seus links de convite." },
      { property: "og:url", content: "https://telegruposbrasil.com/" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Grupos Telegram Brasil | Links de Grupos e Canais do Telegram" },
      { name: "twitter:description", content: "Encontre grupos e canais do Telegram por categoria. Compare comunidades e abra seus links de convite." },
    ],
    links: [
      { rel: "canonical", href: "https://telegruposbrasil.com/" },
    ],
  }),

  component: HomePage,
});

function HomePage() {
  const [q, setQ] = useState("");

  const { data: cats } = useQuery(catsQuery());

  const { data: featured } = useQuery(featuredQuery());

  const { data: popular } = useQuery(popularQuery());

  const { data: recent } = useQuery(recentQuery());

  const { data: counts, isPending: countsPending, isError: countsError } = useQuery(countsQuery());

  const compact = (n: number) =>
    new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(n);

  const stats = directoryStats(counts?.channels ?? 0, counts?.groups ?? 0, cats?.length ?? 0, counts?.views ?? 0);

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-glow" />
        <div className="relative mx-auto max-w-7xl px-4 pt-16 pb-20 sm:px-6 sm:pt-24 sm:pb-28">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
              <Sparkles className="h-3.5 w-3.5" /> Grupos e canais por interesse
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-balance sm:text-6xl">
              <span className="text-primary">Grupos Telegram</span> Brasil: links de grupos e canais
            </h1>
            <p className="mt-5 text-base text-muted-foreground sm:text-lg">
              Encontre grupos de Telegram e canais sobre notícias, ofertas, memes, futebol, tecnologia e estudos. Compare comunidades por categoria, consulte suas descrições e escolha um link de convite. Tem uma comunidade? Cadastre gratuitamente para análise.
            </p>

            <form
              onSubmit={(e) => { e.preventDefault(); if (q.trim()) window.location.href = `/categorias?q=${encodeURIComponent(q.trim())}`; }}
              className="mx-auto mt-8 flex max-w-xl items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-elevated"
            >
              <Search className="ml-2 h-5 w-5 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Busque por canais, grupos ou categorias..."
                aria-label="Buscar comunidades"
                className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none placeholder:text-muted-foreground"
              />
              <Button type="submit">
                Buscar
              </Button>
            </form>

            <div className="mx-auto mt-10 grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              {stats.map((s) => (
                <div
                  key={s.label}
                  className="rounded-2xl border border-border bg-card/60 px-4 py-5 backdrop-blur transition hover:border-primary/40"
                >
                  {(s.label === "Categorias" ? !cats : countsPending) ? (
                    <Skeleton className="mx-auto h-8 w-16 sm:h-9 sm:w-20" />
                  ) : (
                    <div className="font-display text-2xl font-bold sm:text-3xl">{countsError && s.label !== "Categorias" ? "—" : compact(s.value)}</div>
                  )}
                  <div className="mt-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">Explore por categoria</h2>
            <p className="mt-1 text-sm text-muted-foreground">Encontre comunidades sobre o que você ama</p>
          </div>
          <Link to="/categorias" className="hidden items-center gap-1 text-sm font-medium text-primary hover:underline sm:inline-flex">
            Ver todas <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {(cats || []).slice(0, 10).map((c) => (
            <CategoryCard key={c.id} c={c} />
          ))}
        </div>
      </section>

      {/* FEATURED */}
      {featured && featured.length > 0 && (
        <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-accent" />
            <h2 className="font-display text-2xl font-bold sm:text-3xl">Em destaque</h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Comunidades com destaque no diretório</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((c) => (
              <ChannelCard key={c.id} c={c as never} />
            ))}
          </div>
        </section>
      )}

      {/* POPULAR */}
      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <h2 className="font-display text-2xl font-bold sm:text-3xl">Mais populares</h2>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">Os mais votados pela comunidade</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(popular || []).map((c) => (
            <ChannelCard key={c.id} c={c as never} />
          ))}
        </div>
      </section>

      {/* RECENT */}
      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-success" />
          <h2 className="font-display text-2xl font-bold sm:text-3xl">Adicionados recentemente</h2>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(recent || []).map((c) => (
            <ChannelCard key={c.id} c={c as never} />
          ))}
        </div>
      </section>

      {/* BUSCAS POPULARES */}
      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">Buscas populares</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          As listas mais procuradas do diretório
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          {LANDINGS.map((l) => (
            <Link
              key={l.slug}
              to="/$landing"
              params={{ landing: l.slug }}
              className="rounded-full border border-border bg-secondary/40 px-4 py-2 text-sm font-medium text-foreground/90 transition hover:border-primary/50 hover:text-primary"
            >
              {l.keyword}
            </Link>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto mt-24 max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-hero px-6 py-14 text-center shadow-glow sm:px-12">
          <div className="absolute inset-0 bg-gradient-glow opacity-50" />
          <div className="relative">
            <h2 className="font-display text-3xl font-bold text-primary-foreground sm:text-4xl">Tem um canal ou grupo?</h2>
            <p className="mx-auto mt-3 max-w-xl text-primary-foreground/90">
              Apresente sua comunidade a quem procura grupos e canais do Telegram. O cadastro gratuito passa por análise.
            </p>
            <Link
              to="/enviar"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-background px-6 py-3 text-sm font-semibold text-foreground transition hover:scale-105"
            >
              <Plus className="h-4 w-4" /> Cadastrar meu canal grátis
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
