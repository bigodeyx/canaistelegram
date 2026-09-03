import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ChannelCard } from "@/components/ChannelCard";
import { ChannelGridSkeleton } from "@/components/ChannelGridSkeleton";
import { RelatedLinksHub } from "@/components/RelatedLinksHub";
import { Search, Users, Plus } from "lucide-react";
import { useState } from "react";
import { z } from "zod";

const searchSchema = z.object({
  sort: z.enum(["top", "new", "popular"]).optional().catch("top"),
});

const URL = "https://www.canaistelegram.online/grupos";

const TOP_TITLE = "Melhores Grupos Adultos no Telegram — Grátis e Atualizados 2026";
const TOP_DESCRIPTION =
  "Se você procura os melhores grupos adultos do telegram, chegou ao lugar certo. Reunimos abaixo o ranking atualizado dos grupos adultos do telegram e +18 telegram mais votados e acessados pela comunidade. Tudo grátis, organizado e atualizado todos os dias.";

const NEW_TITLE = "Grupos do Telegram Atualizados — Novos Canais Todos os Dias";
const NEW_DESCRIPTION =
  "Descubra os grupos do Telegram mais recentes do Brasil. Lista atualizada diariamente com novas comunidades para você entrar.";

const POPULAR_TITLE = "Grupos do Telegram Populares — Os Mais Acessados em 2026";
const POPULAR_DESCRIPTION =
  "Veja os grupos do Telegram mais populares e acessados pela comunidade brasileira. Ranking atualizado todo dia.";

const FAQS = [
  {
    question: "Como achar grupos no Telegram?",
    answer:
      "A forma mais rápida de achar grupos no Telegram é usando um diretório como o CanaisTelegram.online: navegue por categoria, abra o grupo e toque em 'Entrar no grupo' para ir direto ao aplicativo. Você também pode usar a busca interna do Telegram digitando o nome de um tema (ex: 'futebol brasil'), mas a busca nativa só mostra grupos públicos e ordena por relevância pouco transparente.",
  },
  {
    question: "Como encontrar grupos no Telegram por interesse?",
    answer:
      "Use as categorias do CanaisTelegram (notícias, tecnologia, memes, esportes, criptomoedas, educação, saúde, filmes, jogos, ofertas e adultos) para filtrar grupos por tema. Cada grupo tem descrição, votos da comunidade e número de visualizações, ajudando a escolher o melhor antes de entrar.",
  },
  {
    question: "Como entrar em um grupo do Telegram?",
    answer:
      "Para entrar em um grupo público, basta tocar no link de convite (t.me/...) ou no botão 'Entrar no grupo' na página do CanaisTelegram. Você será redirecionado para o app do Telegram e só precisa confirmar a entrada. Não é necessário pagar nem se cadastrar em lugar nenhum.",
  },
  {
    question: "Como procurar grupos no Telegram dentro do próprio app?",
    answer:
      "Abra o Telegram, toque na lupa de busca e digite uma palavra-chave (ex: 'memes', 'concursos', 'ofertas'). O app mostra usuários, canais e grupos públicos que correspondem ao termo. A limitação é que só aparecem grupos com nome público — a maioria dos grupos brasileiros é privada e só pode ser encontrada por link de convite em diretórios.",
  },
  {
    question: "Qual a diferença entre grupo e canal no Telegram?",
    answer:
      "Em um grupo, todos os membros podem enviar mensagens e interagir entre si — é uma comunidade. Em um canal, apenas administradores publicam e os membros consomem o conteúdo de forma passiva, como uma newsletter. Grupos suportam até 200 mil membros; canais não têm limite.",
  },
  {
    question: "Grupos do Telegram são gratuitos e seguros?",
    answer:
      "Sim. Entrar em qualquer grupo público do Telegram é gratuito. Para sua segurança, prefira grupos listados em diretórios moderados como o CanaisTelegram, evite enviar dados pessoais ou financeiros em grupos abertos e use a configuração de privacidade do Telegram para ocultar seu número de telefone.",
  },
  {
    question: "Quantos membros um grupo do Telegram pode ter?",
    answer:
      "Grupos do Telegram suportam até 200.000 membros — muito mais do que o WhatsApp. Acima disso, é recomendado converter para canal de transmissão ou criar um grupo com tópicos (mini-fóruns dentro do mesmo grupo).",
  },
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

export const Route = createFileRoute("/grupos")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ sort: search.sort || "top" }),
  loader: ({ deps }) => ({ ...getMeta(deps.sort), sort: deps.sort }),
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

  const getPageContent = (sort: "top" | "new" | "popular") => {
    switch (sort) {
      case "new":
        return {
          title: "Grupos do Telegram Atualizados — Novos Canais Todos os Dias",
          description: "Descubra os grupos do Telegram mais recentes do Brasil. Lista atualizada diariamente com novas comunidades para você entrar.",
          heading: "Grupos do Telegram Atualizados",
          subheading: "Os grupos do Telegram mais recentes, adicionados e revisados todos os dias pela nossa equipe.",
        };
      case "popular":
        return {
          title: "Grupos do Telegram Populares — Os Mais Acessados em 2026",
          description: "Veja os grupos do Telegram mais populares e acessados pela comunidade brasileira. Ranking atualizado todo dia.",
          heading: "Grupos do Telegram Populares",
          subheading: "Os grupos do Telegram mais acessados e visitados no momento. Entre nas comunidades em alta agora.",
        };
      default:
        return {
          title: "Melhores Grupos Adultos no Telegram — Grátis e Atualizados 2026",
          description: "Ranking atualizado dos grupos adultos e +18 do Telegram mais votados e acessados pela comunidade. Tudo grátis, organizado e atualizado todos os dias.",
          heading: "Melhores Grupos Adultos no Telegram",
          subheading: "Ranking atualizado dos grupos adultos e +18 do Telegram mais votados e acessados pela comunidade. Tudo grátis, organizado e atualizado todos os dias.",
        };
    }
  };

  const { heading, subheading } = getPageContent(sort);

  const { data: groups, isLoading } = useQuery({
    queryKey: ["grupos-all", sort],
    retry: 1,
    staleTime: 60_000,
    queryFn: async () => {
      let query = supabase
        .from("channels")
        .select("*, category:categories(name,slug)")
        .eq("status", "approved")
        .eq("type", "group");

      if (sort === "top") {
        query = query.eq("is_adult", true).order("votes_up", { ascending: false });
      } else if (sort === "new") {
        query = query.eq("is_adult", false).order("created_at", { ascending: false });
      } else {
        query = query.eq("is_adult", false).order("views", { ascending: false });
      }

      const { data, error } = await query.limit(60);
      if (error) throw error;
      return data;
    },
  });

  const filtered = (groups || []).filter((g: any) =>
    q ? `${g.title} ${g.description}`.toLowerCase().includes(q.toLowerCase()) : true
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-3 py-1 text-xs font-semibold text-muted-foreground">
          <Users className="h-3.5 w-3.5" /> {sort === "top" ? "Ranking +18" : "Diretório de grupos"}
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
            placeholder="Buscar grupo por nome ou tema..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
      </header>

      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold">
          Top grupos em alta agora {isLoading ? "" : `(${filtered.length})`}
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading ? (
            <ChannelGridSkeleton count={6} />
          ) : (
            filtered.map((c) => <ChannelCard key={c.id} c={c as never} />)
          )}
        </div>
        {!isLoading && filtered.length === 0 && (
          <div className="mt-12 rounded-2xl border border-border bg-secondary/30 p-10 text-center">
            <p className="text-muted-foreground">Nenhum grupo encontrado com esse termo.</p>
          </div>
        )}
      </section>

      <section className="mt-16 rounded-2xl border border-border bg-gradient-card p-6 sm:p-10">
        <h2 className="font-display text-2xl font-bold">Como entrar em um grupo do Telegram</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-6 text-foreground/90">
          <li>Escolha um grupo da lista acima de acordo com o seu interesse.</li>
          <li>Toque no card para abrir a página completa do grupo.</li>
          <li>Clique em <strong>"Entrar no grupo"</strong> — você vai direto para o app do Telegram.</li>
          <li>Confirme a entrada no Telegram. Pronto, você já faz parte da comunidade.</li>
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

      <RelatedLinksHub
        intent={sort === "top" ? "adult" : "sfw"}
        title={sort === "top" ? "Mais categorias +18 e canais em destaque" : "Explore mais categorias e canais do Telegram"}
        intro={sort === "top"
          ? "Navegue por nichos adultos ou abra direto os canais mais votados do momento."
          : "Selecionamos as categorias e canais mais populares para você continuar explorando."}
      />


      <div className="mt-16 flex flex-col items-center gap-3 rounded-2xl border border-border bg-gradient-hero p-8 text-center text-primary-foreground">
        <h3 className="font-display text-2xl font-bold">Tem um grupo do Telegram?</h3>
        <p className="max-w-xl text-sm opacity-90">
          Cadastre seu grupo grátis e receba novos membros do CanaisTelegram — o maior diretório
          de grupos e canais do Telegram em português.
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
