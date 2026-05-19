import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ChannelCard } from "@/components/ChannelCard";
import { AgeGate } from "@/components/AgeGate";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/categoria/$slug")({
  head: ({ params }) => {
    const name = params.slug.replace(/-/g, " ");
    const title = `Canais de ${name} — CanaisTelegram`;
    const description = `Os melhores canais e grupos do Telegram da categoria ${name}, organizados e votados pela comunidade brasileira.`;
    const url = `https://www.canaistelegram.online/categoria/${params.slug}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:type", content: "website" },
      ],
      links: [{ rel: "canonical", href: url }],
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
      ],
    };
  },
  component: CategoriaPage,
});


function CategoriaPage() {
  const { slug } = Route.useParams();

  const { data: cat } = useQuery({
    queryKey: ["category", slug],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").eq("slug", slug).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: channels, isLoading } = useQuery({
    queryKey: ["channels-by-category", slug],
    enabled: !!cat?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("channels")
        .select("*, category:categories(name,slug)")
        .eq("status", "approved")
        .eq("category_id", cat!.id)
        .order("votes_up", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  if (cat === null) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold">Categoria não encontrada</h1>
        <Link to="/categorias" className="mt-4 inline-block text-primary hover:underline">Ver todas as categorias</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      {cat?.is_adult && <AgeGate />}
      <Link to="/categorias" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Todas categorias
      </Link>
      <div className="mt-4 flex items-center gap-2">
        <h1 className="font-display text-4xl font-bold sm:text-5xl">{cat?.name || "Carregando..."}</h1>
        {cat?.is_adult && <span className="rounded-md bg-adult px-2 py-1 text-xs font-bold text-adult-foreground">+18</span>}
      </div>
      {cat?.description && <p className="mt-2 text-muted-foreground">{cat.description}</p>}

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(channels || []).map((c) => <ChannelCard key={c.id} c={c as never} />)}
      </div>
      {!isLoading && channels && channels.length === 0 && (
        <div className="mt-12 rounded-2xl border border-border bg-secondary/30 p-10 text-center">
          <p className="text-muted-foreground">Nenhum canal cadastrado nesta categoria ainda.</p>
          <Link to="/enviar" className="mt-4 inline-flex rounded-xl bg-gradient-hero px-5 py-2.5 text-sm font-semibold text-primary-foreground">
            Seja o primeiro a cadastrar
          </Link>
        </div>
      )}
    </div>
  );
}
