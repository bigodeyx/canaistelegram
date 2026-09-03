import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AgeGate } from "@/components/AgeGate";
import { ArrowLeft, Send, TrendingUp } from "lucide-react";

const BASE = "https://www.canaistelegram.online";

function humanize(slug: string) {
  return slug
    .split("-")
    .map((w) => (w.length > 2 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

async function loadTopChannels(slug: string) {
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
      .limit(10);
    channels = data ?? [];
  }

  // Fallback: nunca deixar a lista vazia no HTML inicial.
  if (channels.length === 0) {
    const { data } = await supabase
      .from("channels")
      .select("*, category:categories(name,slug)")
      .eq("status", "approved")
      .order("votes_up", { ascending: false })
      .limit(10);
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

export const Route = createFileRoute("/melhores-canais/$slug")({
  loader: ({ params }) => loadTopChannels(params.slug),

  head: ({ params }) => {
    const name = humanize(params.slug);
    const title = `Melhores Canais de ${name} no Telegram — Top 10 Mais Votados`;
    const description = `Ranking dos melhores canais de ${name} no Telegram, ordenados pelos votos reais dos usuários. Lista revisada manualmente, entrada gratuita e sem cadastro.`;
    const url = `${BASE}/melhores-canais/${params.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        {
          name: "keywords",
          content: `melhores canais de ${name} telegram, top canais ${name}, ranking telegram ${name}, canais ${name} mais votados`,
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
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Início", item: `${BASE}/` },
              { "@type": "ListItem", position: 2, name: "Categorias", item: `${BASE}/categorias` },
              { "@type": "ListItem", position: 3, name: `Melhores canais de ${name}`, item: url },
            ],
          }),
        },
      ],
    };
  },
  component: MelhoresCanaisPage,
});

function MelhoresCanaisPage() {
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
    queryKey: ["top-channels-by-category", slug],
    enabled: !!cat?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("channels")
        .select("*, category:categories(name,slug)")
        .eq("status", "approved")
        .eq("category_id", cat!.id)
        .order("votes_up", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
  });

  const { data: otherCategories } = useQuery({
    queryKey: ["other-categories-top", slug],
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
        <h1 className="font-display text-2xl font-bold">Categoria não encontrada</h1>
        <Link to="/categorias" className="mt-4 inline-block text-primary hover:underline">
          Ver todas as categorias
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      {cat?.is_adult && <AgeGate />}
      <Link to="/categorias" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Todas categorias
      </Link>

      <h1 className="mt-4 font-display text-4xl font-bold sm:text-5xl">
        Melhores canais de {name} no Telegram
      </h1>
      <p className="mt-3 max-w-3xl text-muted-foreground">
        Este é o ranking dos <strong className="text-foreground">canais de {name} mais votados</strong> do CanaisTelegram.
        Diferente da lista completa da categoria, aqui aparecem apenas as {channels?.length ?? 10} comunidades com melhor
        avaliação da comunidade — ideal para quem quer entrar direto nos grupos mais ativos, sem perder tempo testando links
        mortos.
      </p>

      <ol className="mt-10 space-y-3">
        {(channels || []).map((c, i) => (
          <li key={c.id}>
            <Link
              to="/canal/$slug"
              params={{ slug: c.slug }}
              className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 transition hover:-translate-y-0.5 hover:shadow-elevated"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-hero font-display text-lg font-bold text-primary-foreground">
                {i + 1}
              </span>
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-gradient-hero">
                {c.image_url ? (
                  <img src={c.image_url} alt={c.title} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Send className="h-6 w-6 text-primary-foreground/90" strokeWidth={1.5} />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="line-clamp-1 font-display text-base font-bold">{c.title}</h2>
                <p className="line-clamp-1 text-sm text-muted-foreground">{c.description}</p>
              </div>
              <span className="hidden shrink-0 items-center gap-1 text-sm font-semibold text-primary sm:flex">
                <TrendingUp className="h-4 w-4" /> {c.votes_up}
              </span>
            </Link>
          </li>
        ))}
      </ol>

      {channels && channels.length === 0 && (
        <div className="mt-12 rounded-2xl border border-border bg-secondary/30 p-10 text-center">
          <p className="text-muted-foreground">Ainda não há canais votados nesta categoria.</p>
          <Link
            to="/enviar"
            className="mt-4 inline-flex rounded-xl bg-gradient-hero px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            Cadastrar o primeiro
          </Link>
        </div>
      )}

      <section className="mt-14 rounded-2xl border border-border bg-secondary/20 p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold">Como esse ranking de {name} é montado</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          A ordem é definida pelos votos positivos que cada canal recebe dos próprios visitantes — não por pagamento nem por
          data de cadastro. Cada link passa por moderação manual antes de entrar na lista, e canais que saem do ar são
          removidos. Se quiser ver a lista completa em vez do top 10, abra a{" "}
          <Link to="/categoria/$slug" params={{ slug }} className="text-primary hover:underline">
            categoria {name}
          </Link>{" "}
          ou o guia de{" "}
          <Link to="/grupos-telegram/$slug" params={{ slug }} className="text-primary hover:underline">
            grupos de {name}
          </Link>
          .
        </p>
      </section>

      {otherCategories && otherCategories.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-xl font-bold">Rankings de outras categorias</h2>
          <div className="mt-5 flex flex-wrap gap-2 text-sm">
            {otherCategories.map((c) => (
              <Link
                key={c.slug}
                to="/melhores-canais/$slug"
                params={{ slug: c.slug }}
                className="rounded-full border border-border bg-background px-3 py-1.5 hover:border-primary/40"
              >
                Melhores de {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-14 rounded-2xl border border-border bg-secondary/30 p-8 text-center">
        <h2 className="font-display text-lg font-bold">Tem um canal de {name}?</h2>
        <p className="mt-2 text-sm text-muted-foreground">Cadastre gratuitamente e concorra a uma vaga neste top 10.</p>
        <Link
          to="/enviar"
          className="mt-4 inline-flex rounded-xl bg-gradient-hero px-6 py-3 text-sm font-semibold text-primary-foreground"
        >
          Cadastrar canal
        </Link>
      </div>
    </div>
  );
}
