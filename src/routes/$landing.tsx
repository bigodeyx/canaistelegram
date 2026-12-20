import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { PUBLIC_CHANNEL_CARD_SELECT } from "@/lib/public-channel-fields";
import { ChannelCard } from "@/components/ChannelCard";
import { RelatedLinksHub } from "@/components/RelatedLinksHub";
import { LANDINGS, LANDINGS_BY_SLUG, type Landing } from "@/lib/landings";
import { selectLandingEntries, normalizeLandingText } from "@/lib/landing-selection";
import { faqJsonLd } from "@/lib/channel-seo";
import { fallbackHead } from "@/lib/page-indexing";
import { RouteLoadError } from "@/components/RouteLoadError";
import { Search, Plus, ShieldAlert } from "lucide-react";
import { useState } from "react";

const BASE = "https://telegruposbrasil.com";

type Chan = {
  id: string;
  title: string;
  description: string | null;
  category?: { name: string; slug: string } | null;
  votes_up?: number | null;
  type: string;
  is_adult: boolean;
};

async function loadLandingItems(landing: Landing) {
  const select = PUBLIC_CHANNEL_CARD_SELECT;
  const pool: Chan[] = [];
  // Search the approved catalogue, not only its first most-voted entries.
  for (let from = 0; ; from += 500) {
    let query = supabase
      .from("channels")
      .select(select)
      .eq("status", "approved")
      .order("votes_up", { ascending: false })
      .order("id", { ascending: true })
      .range(from, from + 499);
    if (landing.filter.adult !== undefined) query = query.eq("is_adult", landing.filter.adult);
    if (landing.filter.type) query = query.eq("type", landing.filter.type);
    const { data, error } = await query;
    if (error) throw error;
    const rows = (data ?? []) as unknown as Chan[];
    pool.push(...rows);
    if (rows.length < 500) break;
  }
  const matched = selectLandingEntries(pool, landing);
  return { items: matched.slice(0, 60), matchedCount: matched.length };
}

export const Route = createFileRoute("/$landing")({
  loader: async ({ params }) => {
    const landing = LANDINGS_BY_SLUG.get(params.landing);
    if (!landing) throw notFound();
    const { items, matchedCount } = await loadLandingItems(landing);
    return { landing, items, matchedCount };
  },
  head: ({ loaderData, match }) => {
    const fallback = fallbackHead(match.status, !!loaderData, "Página não encontrada | GruposTelegram");
    if (fallback || !loaderData) return fallback ?? {};
    const l = loaderData.landing;
    const url = `${BASE}/${l.slug}`;
    const isAdult = l.filter.adult === true;
    return {
      meta: [
        { title: l.title },
        { name: "description", content: l.description },
        { name: "keywords", content: l.keyword },
        ...(isAdult ? [{ name: "rating", content: "adult" }] : []),
        { property: "og:title", content: l.title },
        { property: "og:description", content: l.description },
        { property: "og:url", content: url },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: l.title },
        { name: "twitter:description", content: l.description },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: l.title,
            description: l.description,
            url,
            inLanguage: "pt-BR",
            isFamilyFriendly: !isAdult,
          }),
        },
        { type: "application/ld+json", children: JSON.stringify(faqJsonLd(l.faqs)) },
      ],
    };
  },
  component: LandingPage,
  errorComponent: RouteLoadError,
});

function LandingPage() {
  const { landing, items, matchedCount } = Route.useLoaderData();
  const [q, setQ] = useState("");

  const filtered = items.filter((c) =>
    normalizeLandingText(`${c.title} ${c.description ?? ""} ${c.category?.name ?? ""}`).includes(normalizeLandingText(q)),
  );

  const isAdult = landing.filter.adult === true;


  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="text-center">
        {isAdult && (
          <span className="inline-flex items-center gap-2 rounded-full border border-adult/40 bg-adult/10 px-3 py-1 text-xs font-semibold text-adult">
            <ShieldAlert className="h-3.5 w-3.5" /> Conteúdo +18 — somente adultos
          </span>
        )}
        <h1 className="mt-4 font-display text-4xl font-bold leading-tight sm:text-5xl">
          {landing.h1}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">{landing.intro}</p>

        <div className="mx-auto mt-6 flex max-w-xl items-center gap-2 rounded-2xl border border-border bg-secondary/40 px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar pelo nome..."
            aria-label="Buscar comunidades nesta lista"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
      </header>

      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold">
          Comunidades sobre este tema ({filtered.length})
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {matchedCount > 0
            ? `${matchedCount} cadastro(s) relacionado(s) ao tema no diretório${matchedCount > items.length ? `; exibindo ${items.length}` : ""}. Confira a descrição de cada comunidade antes de entrar.`
            : "Ainda não há comunidades cadastradas para este tema. Explore as categorias ou envie uma comunidade relacionada."}
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <ChannelCard key={c.id} c={c as never} />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="mt-12 rounded-2xl border border-border bg-secondary/30 p-10 text-center">
            <p className="text-muted-foreground">Nada encontrado para esse termo no momento.</p>
          </div>
        )}
      </section>


      {landing.body.map((b) => (
        <section
          key={b.heading}
          className="mt-12 border-t border-border pt-8"
        >
          <h2 className="font-display text-2xl font-bold">{b.heading}</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">{b.text}</p>
        </section>
      ))}

      <section className="mt-16">
        <h2 className="font-display text-2xl font-bold">Perguntas frequentes</h2>
        <div className="mt-6 space-y-4">
          {landing.faqs.map((f) => (
            <details
              key={f.question}
              className="group rounded-2xl border border-border bg-secondary/30 p-5"
            >
              <summary className="cursor-pointer font-display text-base font-semibold marker:hidden">
                {f.question}
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-16">
        <h2 className="font-display text-2xl font-bold">Buscas relacionadas</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {LANDINGS.filter((l) => l.slug !== landing.slug && (l.filter.adult === true) === isAdult).map((l) => (
            <Link
              key={l.slug}
              to="/$landing"
              params={{ landing: l.slug }}
              className="rounded-full border border-border bg-secondary/40 px-3.5 py-1.5 text-sm text-foreground/90 transition hover:border-primary/50 hover:text-primary"
            >
              {l.keyword}
            </Link>
          ))}
        </div>
      </section>

      <RelatedLinksHub intent={isAdult ? "adult" : "sfw"} />

      <div className="mt-16 flex flex-col items-center gap-3 rounded-2xl border border-border bg-gradient-hero p-8 text-center text-primary-foreground">
        <h3 className="font-display text-2xl font-bold">Tem um canal ou grupo?</h3>
        <p className="max-w-xl text-sm opacity-90">
          Cadastre gratuitamente e apareça nesta e em outras listas do diretório.
        </p>
        <Link
          to="/enviar"
          className="mt-2 inline-flex items-center gap-2 rounded-xl bg-background px-5 py-2.5 text-sm font-semibold text-foreground"
        >
          <Plus className="h-4 w-4" /> Cadastrar grátis
        </Link>
      </div>
    </div>
  );
}
