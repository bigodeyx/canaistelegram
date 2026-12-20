import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PUBLIC_CHANNEL_CARD_SELECT } from "@/lib/public-channel-fields";
import { ChannelCard } from "@/components/ChannelCard";
import { ChannelGridSkeleton } from "@/components/ChannelGridSkeleton";
import { RelatedLinksHub } from "@/components/RelatedLinksHub";
import { Search, Radio, Plus } from "lucide-react";
import { useState } from "react";

const URL = "https://telegruposbrasil.com/canais";
const TITLE = "Canais do Telegram 2026: Lista Atualizada por Categoria";
const DESCRIPTION =
  "Encontre os melhores canais do Telegram do Brasil: notícias, ofertas, futebol, tecnologia, memes, filmes e +18. Lista grátis e atualizada todos os dias.";

const FAQS = [
  {
    question: "Como achar canais no Telegram?",
    answer:
      "A forma mais rápida de achar canais no Telegram é usando um diretório como o CanaisTelegram.online: navegue por categoria, abra o canal e toque em 'Entrar no canal' para ir direto ao aplicativo. Você também pode usar a busca interna do Telegram digitando o nome de um tema, mas a busca nativa só mostra canais públicos.",
  },
  {
    question: "Como encontrar canais no Telegram por interesse?",
    answer:
      "Use as categorias do CanaisTelegram (notícias, tecnologia, memes, esportes, criptomoedas, educação, saúde, filmes, jogos, ofertas e adultos) para filtrar canais por tema. Cada canal tem descrição, votos da comunidade e número de visualizações, ajudando a escolher o melhor antes de entrar.",
  },
  {
    question: "Como entrar em um canal do Telegram?",
    answer:
      "Para entrar em um canal público, basta tocar no link de convite (t.me/...) ou no botão 'Entrar no canal' na página do CanaisTelegram. Você será redirecionado para o app do Telegram e só precisa confirmar a entrada. Não é necessário pagar nem se cadastrar em lugar nenhum.",
  },
  {
    question: "Qual a diferença entre canal e grupo no Telegram?",
    answer:
      "Em um canal, apenas os administradores publicam e os membros consomem o conteúdo de forma passiva, como uma newsletter. Em um grupo, todos os membros podem enviar mensagens e interagir entre si. Canais não têm limite de membros; grupos suportam até 200 mil.",
  },
  {
    question: "Canais do Telegram são gratuitos e seguros?",
    answer:
      "Sim. Entrar em qualquer canal público do Telegram é gratuito. Para sua segurança, prefira canais listados em diretórios moderados como o CanaisTelegram, desconfie de promessas de ganhos rápidos e use as configurações de privacidade do Telegram para ocultar seu número de telefone.",
  },
  {
    question: "Quais são os melhores canais do Telegram em 2026?",
    answer:
      "Os melhores canais variam por interesse: para ofertas e cupons, canais de promoções da Amazon e Mercado Livre lideram; para notícias, canais de grandes portais; para entretenimento, canais de memes e filmes. Veja a lista atualizada acima ordenada pelos votos da comunidade.",
  },
  {
    question: "Como criar um canal no Telegram?",
    answer:
      "Abra o Telegram, toque no ícone de nova mensagem (lápis) e escolha 'Novo canal'. Defina nome, descrição e foto, escolha entre canal público (com @username) ou privado (apenas por link) e comece a publicar. Depois, cadastre seu canal gratuitamente no CanaisTelegram para ganhar membros.",
  },
];

const canaisQuery = () => queryOptions({
    queryKey: ["canais-all"],
    retry: 1,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("channels")
        .select(PUBLIC_CHANNEL_CARD_SELECT)
        .eq("status", "approved")
        .eq("type", "channel")
        .eq("is_adult", false)
        .order("votes_up", { ascending: false })
        .order("views", { ascending: false })
        .order("title", { ascending: true })
        .limit(60);
      if (error) throw error;
      return data;
    },
  });

export const Route = createFileRoute("/canais")({
  loader: ({ context }) => context.queryClient.prefetchQuery(canaisQuery()),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      {
        name: "keywords",
        content:
          "canais telegram, canal telegram, telegram canais, canais de telegram, melhores canais telegram, como achar canais no telegram, canais telegram brasil",
      },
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
  }),
  component: CanaisPage,
});

function CanaisPage() {
  const [q, setQ] = useState("");

  const { data: channels, isLoading } = useQuery(canaisQuery());

  const filtered = (channels || []).filter((c: any) =>
    q ? `${c.title} ${c.description}`.toLowerCase().includes(q.toLowerCase()) : true
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-3 py-1 text-xs font-semibold text-muted-foreground">
          <Radio className="h-3.5 w-3.5" /> Diretório de canais
        </span>
        <h1 className="mt-4 font-display text-4xl font-bold leading-tight sm:text-5xl">
          Canais do Telegram em 2026
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
          Encontre os melhores <strong>canais do Telegram</strong> do Brasil em um só lugar.
          Lista atualizada todos os dias, organizada por categoria e votada pela comunidade.
        </p>

        <div className="mx-auto mt-6 flex max-w-xl items-center gap-2 rounded-2xl border border-border bg-secondary/40 px-4 py-3">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar canal por nome ou tema..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
      </header>

      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold">
          Top canais em alta agora {isLoading ? "" : `(${filtered.length})`}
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
            <p className="text-muted-foreground">Nenhum canal encontrado com esse termo.</p>
          </div>
        )}
      </section>

      <section className="mt-16 rounded-2xl border border-border bg-gradient-card p-6 sm:p-10">
        <h2 className="font-display text-2xl font-bold">Como entrar em um canal do Telegram</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-6 text-foreground/90">
          <li>Escolha um canal da lista acima de acordo com o seu interesse.</li>
          <li>Toque no card para abrir a página completa do canal.</li>
          <li>Clique em <strong>"Entrar no canal"</strong> — você vai direto para o app do Telegram.</li>
          <li>Confirme a entrada no Telegram. Pronto, você já está inscrito.</li>
        </ol>
        <p className="mt-4 text-sm text-muted-foreground">
          Procurando comunidades para conversar? Veja também os{" "}
          <Link to="/grupos" className="font-medium text-primary hover:underline">
            grupos do Telegram
          </Link>
          .
        </p>
      </section>

      <section className="mt-16">
        <h2 className="font-display text-2xl font-bold">Perguntas frequentes sobre canais do Telegram</h2>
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
        intent="mixed"
        title="Continue explorando canais e categorias do Telegram"
        intro="Use os atalhos abaixo para navegar por categoria ou abrir direto os canais mais votados da comunidade."
      />


      <div className="mt-16 flex flex-col items-center gap-3 rounded-2xl border border-border bg-gradient-hero p-8 text-center text-primary-foreground">
        <h3 className="font-display text-2xl font-bold">Tem um canal do Telegram?</h3>
        <p className="max-w-xl text-sm opacity-90">
          Cadastre seu canal grátis e receba novos inscritos do CanaisTelegram — o maior diretório
          de canais e grupos do Telegram em português.
        </p>
        <Link
          to="/enviar"
          className="mt-2 inline-flex items-center gap-2 rounded-xl bg-background px-5 py-2.5 text-sm font-semibold text-foreground"
        >
          <Plus className="h-4 w-4" /> Cadastrar canal grátis
        </Link>
      </div>
    </div>
  );
}
