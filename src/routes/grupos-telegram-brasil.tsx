import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, Search, Users } from "lucide-react";
import { ChannelCard } from "@/components/ChannelCard";
import { RelatedLinksHub } from "@/components/RelatedLinksHub";
import { supabase } from "@/integrations/supabase/client";
import { PUBLIC_CHANNEL_CARD_WITH_SORT_SELECT } from "@/lib/public-channel-fields";

const URL = "https://telegruposbrasil.com/grupos-telegram-brasil";
const TITLE = "Grupos Telegram Brasil — Lista Atualizada";
const DESCRIPTION =
  "Lista organizada de canais e grupos do Telegram no Brasil. Encontre comunidades por tema e entre com um clique.";

export const Route = createFileRoute("/grupos-telegram-brasil")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: TITLE,
          description: DESCRIPTION,
          url: URL,
          inLanguage: "pt-BR",
        }),
      },
    ],
  }),
  component: GruposTelegramBrasilPage,
});

function GruposTelegramBrasilPage() {
  const [query, setQuery] = useState("");

  const { data: entries, isLoading } = useQuery({
    queryKey: ["grupos-telegram-brasil"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("channels")
        .select(PUBLIC_CHANNEL_CARD_WITH_SORT_SELECT)
        .eq("status", "approved")
        .eq("is_adult", false)
        .order("votes_up", { ascending: false })
        .limit(120);
      if (error) throw error;
      return data;
    },
  });

  const groupedEntries = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
    const filtered = (entries ?? []).filter((entry) => {
      if (!normalizedQuery) return true;
      return `${entry.title} ${entry.description} ${entry.category?.name ?? ""}`
        .toLocaleLowerCase("pt-BR")
        .includes(normalizedQuery);
    });

    const groups = new Map<
      string,
      { name: string; slug: string | null; sortOrder: number; entries: typeof filtered }
    >();

    for (const entry of filtered) {
      const name = entry.category?.name ?? "Outros";
      const slug = entry.category?.slug ?? null;
      const key = slug ?? "outros";
      const current = groups.get(key);
      if (current) {
        current.entries.push(entry);
      } else {
        groups.set(key, {
          name,
          slug,
          sortOrder: entry.category?.sort_order ?? Number.MAX_SAFE_INTEGER,
          entries: [entry],
        });
      }
    }

    return [...groups.values()].sort(
      (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "pt-BR"),
    );
  }, [entries, query]);

  const resultCount = groupedEntries.reduce((total, group) => total + group.entries.length, 0);

  return (
    <div className="mx-auto max-w-7xl overflow-x-hidden px-4 py-12 sm:px-6 sm:py-16">
      <header className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-3 py-1 text-xs font-semibold text-muted-foreground">
          <Users className="h-3.5 w-3.5" /> Comunidades brasileiras
        </span>
        <h1 className="mt-4 font-display text-4xl font-bold leading-tight sm:text-5xl">
          Grupos Telegram Brasil
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
          Lista organizada de canais e grupos do Telegram no Brasil. Encontre comunidades por
          tema e entre com um clique.
        </p>

        <div className="mx-auto mt-6 flex max-w-xl items-center gap-2 rounded-2xl border border-border bg-secondary/40 px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por nome, tema ou categoria..."
            aria-label="Buscar canais e grupos"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
      </header>

      <section className="mt-12" aria-labelledby="listagem-heading">
        <h2 id="listagem-heading" className="font-display text-2xl font-bold">
          Canais e grupos por categoria ({resultCount})
        </h2>

        <div className="mt-8 space-y-12">
          {groupedEntries.map((group) => (
            <section key={group.slug ?? group.name}>
              <div className="flex items-end justify-between gap-4 border-b border-border pb-3">
                <h3 className="font-display text-xl font-bold">{group.name}</h3>
                {group.slug && (
                  <Link
                    to="/categoria/$slug"
                    params={{ slug: group.slug }}
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    Ver categoria
                  </Link>
                )}
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.entries.map((entry) => (
                  <ChannelCard key={entry.id} c={entry as never} />
                ))}
              </div>
            </section>
          ))}
        </div>

        {!isLoading && resultCount === 0 && (
          <div className="mt-12 rounded-2xl border border-border bg-secondary/30 p-10 text-center">
            <p className="text-muted-foreground">Nenhum canal ou grupo encontrado com esse termo.</p>
          </div>
        )}
      </section>

      <RelatedLinksHub
        intent="sfw"
        title="Continue explorando comunidades do Telegram"
        intro="Navegue por outras categorias ou descubra os canais mais votados pela comunidade."
      />

      <div className="mt-16 flex flex-col items-center gap-3 rounded-2xl border border-border bg-gradient-hero p-8 text-center text-primary-foreground">
        <h2 className="font-display text-2xl font-bold">Tem um canal ou grupo no Telegram?</h2>
        <p className="max-w-xl text-sm opacity-90">
          Cadastre gratuitamente e apresente sua comunidade para pessoas de todo o Brasil.
        </p>
        <Link
          to="/enviar"
          className="mt-2 inline-flex items-center gap-2 rounded-xl bg-background px-5 py-2.5 text-sm font-semibold text-foreground"
        >
          <Plus className="h-4 w-4" /> Cadastrar canal ou grupo
        </Link>
      </div>
    </div>
  );
}