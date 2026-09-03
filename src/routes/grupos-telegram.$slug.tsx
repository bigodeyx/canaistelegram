import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ChannelCard } from "@/components/ChannelCard";
import { AgeGate } from "@/components/AgeGate";
import { ArticleFAQ } from "@/components/blog/ArticleFAQ";
import { faqJsonLd } from "@/lib/channel-seo";
import type { FAQ } from "@/lib/article-faqs";
import { ArrowLeft } from "lucide-react";

const BASE = "https://www.canaistelegram.online";

function humanize(slug: string) {
  return slug
    .split("-")
    .map((w) => (w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

/** Auto-generated FAQ for each theme guide page. */
function buildGroupGuideFaqs(name: string): FAQ[] {
  return [
    {
      question: `Como entrar em grupos de ${name} no Telegram?`,
      answer: `Escolha um grupo de ${name} nesta página, abra a página dele e toque em “Entrar no grupo”. Você é levado direto ao aplicativo do Telegram e confirma a entrada em um clique, sem cadastro no CanaisTelegram.`,
    },
    {
      question: `Os grupos de ${name} são gratuitos?`,
      answer: `Sim. Entrar em qualquer grupo público de ${name} listado aqui é gratuito. Nenhum grupo legítimo pede pagamento para liberar o acesso — desconfie de quem cobrar.`,
    },
    {
      question: `Os links de grupos de ${name} estão ativos?`,
      answer: `Todos os links passam por moderação manual e são revisados periodicamente. Se encontrar um convite expirado, avise pela página do grupo para que a listagem seja corrigida.`,
    },
    {
      question: `Quantos grupos de ${name} posso entrar?`,
      answer: `O Telegram permite participar de centenas de grupos e canais na mesma conta. Você pode entrar em quantos grupos de ${name} quiser e sair a qualquer momento.`,
    },
    {
      question: `Como saber se um grupo de ${name} está ativo?`,
      answer: `Prefira os grupos com mais votos positivos e mais visualizações nesta lista — são os indicadores mais confiáveis de comunidade ativa. Grupos sem movimento tendem a cair na ordenação automaticamente.`,
    },
    {
      question: `É seguro entrar em grupos de ${name} no Telegram?`,
      answer: `Sim, com cuidados básicos: nunca envie dados bancários ou códigos de verificação, oculte seu número nas configurações de privacidade do Telegram e prefira grupos listados em diretórios moderados como o CanaisTelegram.`,
    },
  ];
}


async function loadGroupsForTheme(slug: string) {
  const { data: cat } = await supabase
    .from("categories")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  let channels: any[] = [];
  if (cat?.id) {
    const { data } = await supabase
      .from("channels")
      .select("*, category:categories(name,slug)")
      .eq("status", "approved")
      .eq("category_id", cat.id)
      .order("votes_up", { ascending: false })
      .limit(12);
    channels = data ?? [];
  }
  if (channels.length === 0) {
    const { data } = await supabase
      .from("channels")
      .select("*, category:categories(name,slug)")
      .eq("status", "approved")
      .order("votes_up", { ascending: false })
      .limit(12);
    channels = data ?? [];
  }

  const { data: otherCategories } = await supabase
    .from("categories")
    .select("name,slug")
    .neq("slug", slug)
    .order("sort_order", { ascending: true })
    .limit(14);

  return { cat: cat ?? null, channels, otherCategories: otherCategories ?? [] };
}

export const Route = createFileRoute("/grupos-telegram/$slug")({
  loader: ({ params }) => loadGroupsForTheme(params.slug),

  head: ({ params }) => {
    const name = humanize(params.slug);
    const title = `Grupos de ${name} no Telegram — Como Entrar Grátis`;
    const description = `Guia rápido para entrar em grupos de ${name} no Telegram: links ativos, passo a passo em 3 cliques e dicas para não cair em grupo morto ou golpe.`;
    const url = `${BASE}/grupos-telegram/${params.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        {
          name: "keywords",
          content: `grupos de ${name} telegram, entrar grupo ${name} telegram, link grupo ${name}, grupo telegram ${name} brasil`,
        },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "HowTo",
            name: `Como entrar em um grupo de ${name} no Telegram`,
            description,
            step: [
              { "@type": "HowToStep", position: 1, name: "Escolha o grupo", text: `Navegue pela lista de grupos de ${name} desta página e abra o que mais combina com o que você procura.` },
              { "@type": "HowToStep", position: 2, name: "Abra a página do canal", text: "Confira a descrição, a categoria e os votos da comunidade para confirmar que o grupo está ativo." },
              { "@type": "HowToStep", position: 3, name: "Toque em Entrar", text: "Você é redirecionado ao aplicativo do Telegram e basta confirmar a entrada. É gratuito e não exige cadastro no site." },
            ],
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Início", item: `${BASE}/` },
              { "@type": "ListItem", position: 2, name: "Grupos", item: `${BASE}/grupos` },
              { "@type": "ListItem", position: 3, name: `Grupos de ${name}`, item: url },
            ],
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify(faqJsonLd(buildGroupGuideFaqs(name))),
        },
      ],

    };
  },
  component: GruposTemaPage,
});

function GruposTemaPage() {
  const { slug } = Route.useParams();
  const fallbackName = humanize(slug);

  const { data: cat } = useQuery({
    queryKey: ["category", slug],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").eq("slug", slug).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: channels } = useQuery({
    queryKey: ["groups-by-category", slug],
    enabled: !!cat?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("channels")
        .select("*, category:categories(name,slug)")
        .eq("status", "approved")
        .eq("category_id", cat!.id)
        .order("votes_up", { ascending: false })
        .limit(12);
      if (error) throw error;
      return data;
    },
  });

  const { data: otherCategories } = useQuery({
    queryKey: ["other-categories-groups", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("name,slug")
        .neq("slug", slug)
        .order("sort_order", { ascending: true })
        .limit(14);
      if (error) throw error;
      return data;
    },
  });

  const name = cat?.name || fallbackName;

  if (cat === null) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold">Tema não encontrado</h1>
        <Link to="/categorias" className="mt-4 inline-block text-primary hover:underline">
          Ver todas as categorias
        </Link>
      </div>
    );
  }

  const steps = [
    {
      t: "Escolha o grupo certo",
      d: `Percorra os grupos de ${name} listados abaixo. A descrição indica o foco de cada comunidade e o número de votos mostra quais estão realmente ativas.`,
    },
    {
      t: "Abra a página do grupo",
      d: "Cada grupo tem uma página própria no CanaisTelegram, com descrição completa, categoria e link verificado pela moderação.",
    },
    {
      t: 'Toque em "Entrar"',
      d: "O botão abre direto o aplicativo do Telegram. Basta confirmar a entrada — não é preciso criar conta no site nem pagar nada.",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      {cat?.is_adult && <AgeGate />}
      <Link to="/grupos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Todos os grupos
      </Link>

      <h1 className="mt-4 font-display text-4xl font-bold sm:text-5xl">Grupos de {name} no Telegram</h1>
      <p className="mt-3 max-w-3xl text-muted-foreground">
        Procurando <strong className="text-foreground">grupos de {name} no Telegram</strong> que funcionem de verdade? Abaixo
        você encontra as comunidades de {name} mais ativas do CanaisTelegram, com link verificado e entrada em três cliques.
        Todos os links passam por moderação manual, então você não perde tempo com convite expirado.
      </p>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        {steps.map((s, i) => (
          <div key={i} className="rounded-2xl border border-border bg-secondary/20 p-5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-hero font-display text-sm font-bold text-primary-foreground">
              {i + 1}
            </span>
            <h2 className="mt-3 font-display text-base font-bold">{s.t}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.d}</p>
          </div>
        ))}
      </section>

      <h2 className="mt-14 font-display text-2xl font-bold">Grupos de {name} disponíveis agora</h2>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(channels || []).map((c) => (
          <ChannelCard key={c.id} c={c as never} />
        ))}
      </div>

      {channels && channels.length === 0 && (
        <div className="mt-8 rounded-2xl border border-border bg-secondary/30 p-10 text-center">
          <p className="text-muted-foreground">Ainda não há grupos de {name} cadastrados.</p>
          <Link
            to="/enviar"
            className="mt-4 inline-flex rounded-xl bg-gradient-hero px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            Seja o primeiro a cadastrar
          </Link>
        </div>
      )}

      <div className="mt-8 flex flex-wrap gap-2 text-sm">
        <Link
          to="/categoria/$slug"
          params={{ slug }}
          className="rounded-full border border-border bg-background px-3 py-1.5 hover:border-primary/40"
        >
          Ver lista completa de {name}
        </Link>
        <Link
          to="/melhores-canais/$slug"
          params={{ slug }}
          className="rounded-full border border-border bg-background px-3 py-1.5 hover:border-primary/40"
        >
          Top 10 canais de {name}
        </Link>
      </div>

      <section className="mt-14 rounded-2xl border border-border bg-secondary/20 p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold">Como não cair em grupo morto ou golpe</h2>
        <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted-foreground">
          <li>• Prefira grupos com mais votos positivos — é o sinal mais confiável de que a comunidade está ativa.</li>
          <li>• Desconfie de qualquer grupo de {name} que peça pagamento, dados bancários ou código de verificação.</li>
          <li>• O Telegram nunca pede seu código de login por mensagem. Nenhum administrador legítimo vai pedir isso.</li>
          <li>• Se um link estiver fora do ar, avise pela página do canal para que a moderação remova.</li>
        </ul>
      </section>

      <ArticleFAQ faqs={buildGroupGuideFaqs(name)} />



      {otherCategories && otherCategories.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-xl font-bold">Grupos de outros temas</h2>
          <div className="mt-5 flex flex-wrap gap-2 text-sm">
            {otherCategories.map((c) => (
              <Link
                key={c.slug}
                to="/grupos-telegram/$slug"
                params={{ slug: c.slug }}
                className="rounded-full border border-border bg-background px-3 py-1.5 hover:border-primary/40"
              >
                Grupos de {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-14 rounded-2xl border border-border bg-secondary/30 p-8 text-center">
        <h2 className="font-display text-lg font-bold">Tem um grupo de {name}?</h2>
        <p className="mt-2 text-sm text-muted-foreground">Cadastre gratuitamente e apareça nesta lista após a moderação.</p>
        <Link
          to="/enviar"
          className="mt-4 inline-flex rounded-xl bg-gradient-hero px-6 py-3 text-sm font-semibold text-primary-foreground"
        >
          Cadastrar grupo
        </Link>
      </div>
    </div>
  );
}
