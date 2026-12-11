import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CategoryCard } from "@/components/CategoryCard";
import { RelatedLinksHub } from "@/components/RelatedLinksHub";
import { Flame } from "lucide-react";

const catsAllQuery = () => queryOptions({
    queryKey: ["categories-all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

export const Route = createFileRoute("/categorias")({
  loader: ({ context }) => context.queryClient.prefetchQuery(catsAllQuery()),
  head: () => ({
    meta: [
      { title: "Todas as Categorias — CanaisTelegram" },
      { name: "description", content: "Veja todas as categorias de canais e grupos do Telegram organizadas. Notícias, tecnologia, memes, esportes e muito mais." },
      { property: "og:title", content: "Todas as Categorias — CanaisTelegram" },
      { property: "og:description", content: "Explore canais e grupos do Telegram por categoria." },
      { property: "og:url", content: "https://telegruposbrasil.com/categorias" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [
      { rel: "canonical", href: "https://telegruposbrasil.com/categorias" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Todas as categorias do Telegram",
          description: "Lista completa de categorias de canais e grupos do Telegram em português.",
          url: "https://telegruposbrasil.com/categorias",
          inLanguage: "pt-BR",
        }),
      },
    ],
  }),

  component: CategoriasPage,
});

function CategoriasPage() {
  const { data: cats } = useQuery(catsAllQuery());

  const sfw = (cats || []).filter((c) => !c.is_adult);
  const adult = (cats || []).filter((c) => c.is_adult);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="font-display text-4xl font-bold sm:text-5xl">Todas as categorias</h1>
      <p className="mt-3 text-muted-foreground">Explore comunidades por tema. Total de <strong className="text-foreground">{cats?.length || 0}</strong> categorias.</p>

      <div className="mt-10">
        <h2 className="font-display text-xl font-semibold">Categorias gerais</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {sfw.map((c) => <CategoryCard key={c.id} c={c} />)}
        </div>
      </div>

      <div className="mt-14">
        <div className="flex items-center gap-2">
          <Flame className="h-5 w-5 text-adult" />
          <h2 className="font-display text-xl font-semibold">+18 — Conteúdo Adulto</h2>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">Acesso restrito a maiores de 18 anos. Verificação de idade obrigatória.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {adult.map((c) => <CategoryCard key={c.id} c={c} />)}
        </div>
      </div>

      <div className="mt-16 rounded-2xl border border-border bg-secondary/30 p-6 text-center">
        <p className="text-sm text-muted-foreground">Não encontrou o que procurava?</p>
        <Link to="/enviar" className="mt-3 inline-flex rounded-xl bg-gradient-hero px-5 py-2.5 text-sm font-semibold text-primary-foreground">
          Cadastrar um novo canal
        </Link>
      </div>

      <RelatedLinksHub
        intent="mixed"
        title="Canais em destaque por categoria"
        intro="Além das categorias acima, veja os canais mais votados agora e os hubs mais acessados do CanaisTelegram."
      />
    </div>
  );
}
