import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { fallbackHead } from "@/lib/page-indexing";
import { RouteNotFound } from "@/components/RouteNotFound";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PUBLIC_CATEGORY_WITH_CHANNELS_SELECT } from "@/lib/public-channel-fields";
import { ChannelCard } from "@/components/ChannelCard";
import { categoryPriorityImageIndex, categoryPriorityImageOrigin } from "@/lib/card-image-policy";
import { AgeGate } from "@/components/AgeGate";
import { RouteLoadError } from "@/components/RouteLoadError";
import { ArrowLeft } from "lucide-react";

// Fetch the category and its approved cards in one PostgREST request. The
// embedded relationship is a LEFT join: an existing empty category stays valid.
// Keep the explicit public projection and existing ranking order.
const categoryQuery = (slug: string) => queryOptions({
  queryKey: ["category-with-channels", slug],
  staleTime: 60_000,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("categories")
      .select(PUBLIC_CATEGORY_WITH_CHANNELS_SELECT)
      .eq("slug", slug)
      .eq("channels.status", "approved")
      .order("votes_up", { referencedTable: "channels", ascending: false })
      .order("views", { referencedTable: "channels", ascending: false })
      .order("title", { referencedTable: "channels", ascending: true })
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return data;
  },
});

const otherCategoriesQuery = (slug: string) => queryOptions({
  queryKey: ["other-categories", slug],
  staleTime: 60_000,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("categories")
      .select("name,slug,is_adult")
      .neq("slug", slug)
      .order("sort_order", { ascending: true })
      .limit(14);
    if (error) throw error;
    return data ?? [];
  },
});

export const Route = createFileRoute("/categoria/$slug")({
  loader: async ({ params, context }) => {
    const qc = context.queryClient;
    const [cat] = await Promise.all([
      qc.ensureQueryData(categoryQuery(params.slug)),
      qc.ensureQueryData(otherCategoriesQuery(params.slug)),
    ]);
    // A category with no groups yet is still a valid page; only a missing one is 404.
    if (!cat) throw notFound();
    return { found: true, priorityImageOrigin: categoryPriorityImageOrigin(cat.channels, cat.is_adult) };
  },
  head: ({ params, loaderData, match }) => {
    const fallback = fallbackHead(match.status, !!loaderData, "Categoria não encontrada | GruposTelegram");
    if (fallback) return fallback;
    const name = params.slug.replace(/-/g, " ");
    const title = `Canais e Grupos de ${name} no Telegram — Lista Atualizada`;
    const description = `Lista atualizada de canais e grupos do Telegram de ${name} no Brasil. Comunidades verificadas, ordenadas pelos votos da comunidade e com entrada gratuita em um clique.`;
    const url = `https://telegruposbrasil.com/categoria/${params.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        {
          name: "keywords",
          content: `canais de ${name} telegram, grupos de ${name} telegram, telegram ${name}, ${name} telegram brasil`,
        },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
      links: [
        { rel: "canonical", href: url },
        ...(loaderData?.priorityImageOrigin
          ? [{ rel: "preconnect", href: loaderData.priorityImageOrigin }]
          : []),
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: title,
            description,
            url,
            inLanguage: "pt-BR",
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Início", item: "https://telegruposbrasil.com/" },
              { "@type": "ListItem", position: 2, name: "Categorias", item: "https://telegruposbrasil.com/categorias" },
              { "@type": "ListItem", position: 3, name, item: url },
            ],
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: [
              {
                "@type": "Question",
                name: `Como entrar em um grupo de ${name} no Telegram?`,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: `Escolha um dos canais ou grupos de ${name} listados nesta página, abra a página do canal e toque em "Entrar". Você é redirecionado direto para o aplicativo do Telegram e basta confirmar a entrada. É gratuito e não exige cadastro.`,
                },
              },
              {
                "@type": "Question",
                name: `Os canais de ${name} listados são gratuitos?`,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: `Sim. Todos os canais e grupos de ${name} listados no CanaisTelegram são públicos e a entrada é 100% gratuita. Nunca cobramos nada pelo acesso aos links.`,
                },
              },
              {
                "@type": "Question",
                name: `Com que frequência a lista de ${name} é atualizada?`,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: `A lista é revisada continuamente: novos canais entram após moderação manual, e a ordem é recalculada pelos votos dos usuários, deixando as comunidades mais ativas no topo.`,
                },
              },
            ],
          }),
        },
      ],
    };
  },
  component: CategoriaPage,
  errorComponent: RouteLoadError,
  notFoundComponent: () => (
    <RouteNotFound title="Categoria não encontrada">
      <Link to="/categorias" className="mt-4 inline-block text-primary hover:underline">Ver todas as categorias</Link>
    </RouteNotFound>
  ),
});



function CategoriaPage() {
  const { slug } = Route.useParams();

  const { data: cat } = useSuspenseQuery(categoryQuery(slug));
  const channels = cat?.channels ?? [];
  const { data: otherCategories } = useSuspenseQuery(otherCategoriesQuery(slug));

  if (!cat) return null;
  const priorityImageIndex = categoryPriorityImageIndex(channels, cat.is_adult);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      {cat?.is_adult && <AgeGate />}
      <Link to="/categorias" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Todas categorias
      </Link>
      <div className="mt-4 flex items-center gap-2">
        <h1 className="font-display text-4xl font-bold sm:text-5xl">{cat.name}</h1>
        {cat?.is_adult && <span className="rounded-md bg-adult px-2 py-1 text-xs font-bold text-adult-foreground">+18</span>}
      </div>
      {cat?.description ? (
        <p className="mt-2 text-muted-foreground">{cat.description}</p>
      ) : cat?.name ? (
        <p className="mt-2 max-w-3xl text-muted-foreground">
          Descubra os melhores <strong className="text-foreground">canais e grupos de {cat.name} no Telegram</strong> do Brasil,
          ranqueados por votos da comunidade e atualizados diariamente. Todos os links foram verificados manualmente para garantir
          que estão ativos.
        </p>
      ) : null}

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {channels.map((c, index) => <ChannelCard key={c.id} c={{ ...c, category: { name: cat.name, slug: cat.slug } }} priorityImage={index === priorityImageIndex} />)}
      </div>
      {channels.length === 0 && (
        <div className="mt-12 rounded-2xl border border-border bg-secondary/30 p-10 text-center">
          <p className="text-muted-foreground">Nenhum canal cadastrado nesta categoria ainda.</p>
          <Link to="/enviar" className="mt-4 inline-flex rounded-xl bg-gradient-hero px-5 py-2.5 text-sm font-semibold text-primary-foreground">
            Seja o primeiro a cadastrar
          </Link>
        </div>
      )}

      {cat && (
        <section className="mt-16 rounded-2xl border border-border bg-secondary/20 p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold">Sobre a categoria {cat.name}</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            A categoria <strong className="text-foreground">{cat.name}</strong> reúne {channels?.length ?? 0}{" "}
            {channels?.length === 1 ? "canal ativo" : "canais ativos"} do Telegram no CanaisTelegram. A lista é reordenada
            automaticamente pelos votos dos usuários — os canais mais curtidos e ativos aparecem primeiro. Se você conhece
            um bom canal desta categoria que ainda não está aqui,{" "}
            <Link to="/enviar" className="text-primary hover:underline">cadastre gratuitamente</Link>.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <Link to="/melhores-canais/$slug" params={{ slug }} className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-primary hover:border-primary">Top 10 canais de {cat.name}</Link>
            <Link to="/grupos-telegram/$slug" params={{ slug }} className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-primary hover:border-primary">Como entrar em grupos de {cat.name}</Link>
            <Link to="/categorias" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">Ver todas as categorias</Link>
            <Link to="/grupos" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">Grupos populares</Link>
            <Link to="/canais" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">Canais mais votados</Link>
            {cat.is_adult && (
              <Link to="/telegram-vazados" className="rounded-full border border-adult/40 bg-adult/10 px-3 py-1 text-adult hover:border-adult/70">Ver lista +18 completa</Link>
            )}
            <Link to="/blog" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">Guias no blog</Link>
          </div>
        </section>
      )}

      {cat && (
        <section className="mt-12">
          <h2 className="font-display text-xl font-bold">
            Perguntas frequentes sobre canais de {cat.name} no Telegram
          </h2>
          <div className="mt-5 space-y-3">
            {[
              {
                q: `Como entrar em um grupo de ${cat.name} no Telegram?`,
                a: `Escolha um dos canais ou grupos de ${cat.name} listados acima, abra a página do canal e toque em "Entrar". Você é redirecionado direto para o aplicativo do Telegram e basta confirmar a entrada — é gratuito e não exige cadastro no site.`,
              },
              {
                q: `Os canais de ${cat.name} listados são gratuitos?`,
                a: `Sim. Todos os canais e grupos de ${cat.name} desta lista são públicos e a entrada é 100% gratuita. O CanaisTelegram nunca cobra pelo acesso aos links.`,
              },
              {
                q: `Com que frequência a lista de ${cat.name} é atualizada?`,
                a: `Continuamente. Novos canais entram após moderação manual e a ordem é recalculada pelos votos dos usuários, mantendo as comunidades mais ativas no topo da página.`,
              },
              {
                q: `Posso cadastrar meu canal de ${cat.name}?`,
                a: `Pode. Basta enviar o link na página de cadastro, escolher a categoria ${cat.name} e aguardar a moderação. A publicação é gratuita.`,
              },
            ].map((f, i) => (
              <details key={i} className="rounded-2xl border border-border bg-secondary/30 p-5">
                <summary className="cursor-pointer font-display text-base font-semibold marker:hidden">
                  {f.q}
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {otherCategories.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-xl font-bold">Outras categorias do Telegram</h2>
          <div className="mt-5 flex flex-wrap gap-2 text-sm">
            {otherCategories.map((c) => (
              <Link
                key={c.slug}
                to="/categoria/$slug"
                params={{ slug: c.slug }}
                className="rounded-full border border-border bg-background px-3 py-1.5 hover:border-primary/40"
              >
                Canais de {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
