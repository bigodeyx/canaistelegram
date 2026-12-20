import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PUBLIC_CHANNEL_CARD_SELECT } from "@/lib/public-channel-fields";
import { ChannelCard } from "@/components/ChannelCard";
import { ChannelGridSkeleton } from "@/components/ChannelGridSkeleton";
import { RelatedLinksHub } from "@/components/RelatedLinksHub";
import { Search, Users, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { buildRankingSearchIndex, filterRankingSearchIndex } from "@/lib/ranking-search";
import { useWebMCP } from "use-webmcp-tool";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";
import { applyOrder } from "@/lib/channel-sort";
import { PUBLIC_RANKING_LIMIT, publicRankingRows } from "@/lib/directory-list";
import { z } from "zod";
import { Button } from "@/components/ui/button";

const searchSchema = z.object({
  sort: z.enum(["top", "new", "popular"]).optional().catch("top"),
});

const URL = "https://telegruposbrasil.com/grupos";

const TOP_TITLE = "Grupos Telegram | Links por Categoria — GruposTelegram";
const TOP_DESCRIPTION =
  "Encontre grupos de Telegram por tema. Compare descrições, veja os mais votados e os mais recentes e escolha uma comunidade para entrar pelo link de convite.";

const NEW_TITLE = "Grupos do Telegram Recentes — GruposTelegram";
const NEW_DESCRIPTION =
  "Descubra os grupos do Telegram mais recentes do Brasil. Veja os cadastros mais recentes do diretório.";

const POPULAR_TITLE = "Grupos do Telegram Populares — Os Mais Acessados em 2026";
const POPULAR_DESCRIPTION =
  "Veja os grupos do Telegram mais populares e acessados pela comunidade brasileira. Ordenados pelas visualizações registradas no diretório.";

const FAQS = [
  { question: "Como achar grupos no Telegram por tema?", answer: "No GruposTelegram, escolha uma categoria ou busque pelo nome e pela descrição na lista exibida. Abra a página da comunidade para consultar suas informações e o link de convite." },
  { question: "Como entrar em um grupo do Telegram?", answer: "Abra a página do grupo e siga o link de convite para o Telegram. A entrada depende das regras da comunidade: pode exigir aprovação de um administrador, e um convite pode expirar." },
  { question: "Preciso pagar para usar este diretório?", answer: "Consultar as listas e abrir os links de convite no GruposTelegram é gratuito. Cada comunidade define suas próprias condições; confira a descrição e as regras antes de entrar." },
  { question: "Qual a diferença entre grupo e canal?", answer: "Grupos são voltados à conversa entre participantes, conforme as permissões dos administradores. Canais são voltados à publicação de conteúdo. Esta página reúne os dois; quem procura só por canais pode usar a seção Canais." },
  { question: "Como os grupos são ordenados?", answer: "Mais votados usa os votos recebidos no diretório. Mais recentes usa a data de cadastro. Mais acessados usa as visualizações registradas no site, não a quantidade de membros no Telegram." },
  { question: "Os convites são garantidos ou os grupos são seguros?", answer: "Não há garantia de que um convite continue ativo ou de que todas as mensagens de uma comunidade sejam seguras. Não compartilhe senhas, códigos de acesso ou dados financeiros. Se encontrar um problema, use a opção de denúncia na página da comunidade." },
];

function getMeta(sort: string) {
  if (sort === "new") {
    return { title: NEW_TITLE, description: NEW_DESCRIPTION };
  }
  if (sort === "popular") {
    return { title: POPULAR_TITLE, description: POPULAR_DESCRIPTION };
  }
  return { title: TOP_TITLE, description: TOP_DESCRIPTION };
}

const gruposQuery = (sort: string) => queryOptions({
    queryKey: ["grupos-all", sort],
    retry: 1,
    staleTime: 60_000,
    queryFn: async () => {
      let query = supabase
        .from("channels")
        .select(PUBLIC_CHANNEL_CARD_SELECT)
        .eq("status", "approved")
        .eq("is_adult", false);

      query = applyOrder(query, sort === "new" || sort === "popular" ? sort : "top");

      const { data, error } = await query.limit(PUBLIC_RANKING_LIMIT);
      if (error) throw error;
      return publicRankingRows(data);
    },
  });

export const Route = createFileRoute("/grupos")({
  
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ sort: search.sort || "top" }),
  loader: async ({ deps, context }) => {
    await context.queryClient.prefetchQuery(gruposQuery(deps.sort));
    return { ...getMeta(deps.sort), sort: deps.sort };
  },
  head: ({ loaderData }) => {
    const { title, description } = loaderData || getMeta("top");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        {
          name: "keywords",
          content:
            "grupos telegram, grupo telegram, telegram grupos, grupos de telegram, como achar grupos no telegram, como encontrar grupos no telegram, como entrar em grupos no telegram, grupos telegram brasil, grupos adultos telegram, +18 telegram",
        },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: URL },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
      links: [{ rel: "canonical", href: URL }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: title,
            description: description,
            url: URL,
            inLanguage: "pt-BR",
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQS.map((f) => ({
              "@type": "Question",
              name: f.question,
              acceptedAnswer: { "@type": "Answer", text: f.answer },
            })),
          }),
        },
      ],
    };
  },
  component: GruposPage,
});

function GruposPage() {
  const { sort } = Route.useLoaderData();
  const [q, setQ] = useState("");

  const [category, setCategory] = useState("");
  const heading = sort === "new" ? "Grupos e canais do Telegram recentes" : sort === "popular" ? "Grupos e canais do Telegram mais acessados" : "Grupos Telegram";
  const subheading = "Escolha pelo tema, compare as informações e abra o convite da comunidade. A lista reúne grupos e canais; os votos e acessos são registrados neste diretório.";

  const { data: groups, isLoading, isError, refetch } = useQuery(gruposQuery(sort));

  const categories = useMemo(() =>
    Array.from(new Map((groups || []).flatMap((group) => group.category ? [[group.category.slug, group.category.name] as const] : [])).entries()),
    [groups],
  );
  const searchIndex = useMemo(() => buildRankingSearchIndex(groups || []), [groups]);
  const filtered = useMemo(() => filterRankingSearchIndex(searchIndex, q, category), [searchIndex, q, category]);

  useWebMCP({
    name: "list_visible_groups",
    description: "List the Telegram groups and channels currently shown on this page, respecting the search and category filter.",
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    execute: () => runWebMCPTool("list_visible_groups", () => {
      if (isLoading) return "Groups are still loading.";
      if (filtered.length === 0) return "No groups shown.";
      return filtered.slice(0, 60).map((g) => `${g.title} — /canal/${g.slug}`).join("\n");
    }),
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-3 py-1 text-xs font-semibold text-muted-foreground">
          <Users className="h-3.5 w-3.5" /> Diretório de grupos
        </span>
        <h1 className="mt-4 font-display text-4xl font-bold leading-tight sm:text-5xl">
          {heading}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
          {subheading}
        </p>

        <div className="mx-auto mt-6 flex max-w-xl items-center gap-2 rounded-2xl border border-border bg-secondary/40 px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Buscar grupos na lista"
            placeholder="Buscar grupo por nome ou tema..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
      </header>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div className="flex flex-wrap gap-2" aria-label="Ordenar grupos">
          {([ ["top", "Mais votados"], ["new", "Mais recentes"], ["popular", "Mais acessados"] ] as const).map(([value, label]) => (
            <Button key={value} asChild variant={sort === value ? "default" : "outline"}>
              <Link to="/grupos" search={{ sort: value }} aria-current={sort === value ? "page" : undefined}>{label}</Link>
            </Button>
          ))}
        </div>
        <label className="flex flex-col gap-2 text-sm font-medium">
          Categoria na lista
          <select aria-label="Categoria na lista" value={category} onChange={(event) => setCategory(event.target.value)} className="h-10 max-w-full rounded-md border border-input bg-background px-3 text-foreground">
            <option value="">Todas as categorias</option>
            {categories.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
          </select>
        </label>
      </div>

      <section className="mt-8">
        <h2 className="font-display text-2xl font-bold">
          {sort === "new" ? "Cadastros mais recentes" : sort === "popular" ? "Mais acessados" : "Mais votados"} {isLoading || isError ? "" : `(${filtered.length})`}
        </h2>
        {isError && <div role="alert" className="mt-6 flex flex-wrap items-center gap-4 text-muted-foreground"><p>Não foi possível carregar a lista.</p><Button variant="outline" onClick={() => refetch()}>Tentar novamente</Button></div>}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading ? (
            <ChannelGridSkeleton count={6} />
          ) : (
            filtered.map((c) => <ChannelCard key={c.id} c={c as never} />)
          )}
        </div>
        {!isLoading && !isError && filtered.length === 0 && (
          <div className="mt-12 rounded-2xl border border-border bg-secondary/30 p-10 text-center">
            <p className="text-muted-foreground">Nenhum grupo ou canal corresponde aos filtros desta lista.</p>
            {(q || category) && <Button variant="outline" className="mt-4" onClick={() => { setQ(""); setCategory(""); }}>Limpar filtros</Button>}
          </div>
        )}
      </section>

      <section className="mt-16 border-t border-border pt-8">
        <h2 className="font-display text-2xl font-bold">Como entrar em um grupo do Telegram</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-6 text-foreground/90">
          <li>Escolha um grupo da lista acima de acordo com o seu interesse.</li>
          <li>Toque no card para abrir a página completa do grupo.</li>
          <li>Clique em <strong>"Entrar no grupo"</strong> — você vai direto para o app do Telegram.</li>
          <li>Confira as regras no Telegram e confirme a entrada ou aguarde a aprovação do administrador.</li>
        </ol>
        <p className="mt-4 text-sm text-muted-foreground">
          Tem um grupo bom?{" "}
          <Link to="/enviar" className="font-medium text-primary hover:underline">
            Cadastre gratuitamente
          </Link>{" "}
          e apareça nessa lista.
        </p>
      </section>

      <section className="mt-16">
        <h2 className="font-display text-2xl font-bold">Perguntas frequentes sobre grupos do Telegram</h2>
        <div className="mt-6 space-y-4">
          {FAQS.map((f, i) => (
            <details
              key={i}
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

      <nav aria-label="Outras listas" className="mt-10 flex flex-wrap gap-5 text-sm font-medium text-primary">
        <Link to="/categorias" className="hover:underline">Todas as categorias</Link>
        <Link to="/canais" className="hover:underline">Canais do Telegram</Link>
        <Link to="/$landing" params={{ landing: "grupos-adultos-telegram" }} className="hover:underline">Grupos +18</Link>
      </nav>
      <RelatedLinksHub intent="sfw" title="Explore outros temas e canais do Telegram" intro="Continue pelas categorias e comunidades do diretório." />

      <div className="mt-16 flex flex-col items-center gap-3 border-t border-border py-8 text-center">
        <h3 className="font-display text-2xl font-bold">Tem um grupo do Telegram?</h3>
        <p className="max-w-xl text-sm opacity-90">
          Cadastre gratuitamente no GruposTelegram para análise e apresente sua comunidade a quem procura pelo seu tema.
        </p>
        <Link
          to="/enviar"
          className="mt-2 inline-flex items-center gap-2 rounded-xl bg-background px-5 py-2.5 text-sm font-semibold text-foreground"
        >
          <Plus className="h-4 w-4" /> Cadastrar grupo grátis
        </Link>
      </div>
    </div>
  );
}
