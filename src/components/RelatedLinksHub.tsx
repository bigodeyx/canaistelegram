import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import * as Icons from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Compass, Flame, Send } from "lucide-react";

type Intent = "sfw" | "adult" | "mixed";

interface RelatedLinksHubProps {
  /**
   * "sfw" → só categorias/canais gerais.
   * "adult" → só categorias/canais +18.
   * "mixed" → mostra os dois lados.
   */
  intent?: Intent;
  /** Slug de categoria a excluir da lista (para páginas de categoria/canal). */
  excludeCategorySlug?: string;
  /** Slug de canal a excluir (para páginas de canal). */
  excludeChannelSlug?: string;
  /** Título opcional. */
  title?: string;
  /** Copy contextual acima dos chips. */
  intro?: string;
}

type CatRow = { slug: string; name: string; icon: string | null; is_adult: boolean };
type ChanRow = {
  slug: string;
  title: string;
  is_adult: boolean;
  type: string;
  category: { slug: string; name: string } | null;
};

export function RelatedLinksHub({
  intent = "mixed",
  excludeCategorySlug,
  excludeChannelSlug,
  title = "Continue explorando o CanaisTelegram",
  intro = "Descubra outros canais e categorias populares selecionados pela comunidade.",
}: RelatedLinksHubProps) {
  const { data: cats } = useQuery({
    queryKey: ["hub-cats", intent],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("categories")
        .select("slug,name,icon,is_adult")
        .order("sort_order");
      return (data ?? []) as CatRow[];
    },
  });

  const { data: channels } = useQuery({
    queryKey: ["hub-channels", intent],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      let q = supabase
        .from("channels")
        .select("slug,title,is_adult,type,category:categories(slug,name)")
        .eq("status", "approved")
        .order("votes_up", { ascending: false })
        .limit(30);
      if (intent === "sfw") q = q.eq("is_adult", false);
      if (intent === "adult") q = q.eq("is_adult", true);
      const { data } = await q;
      return (data ?? []) as unknown as ChanRow[];
    },
  });

  const filteredCats = (cats ?? []).filter((c) => {
    if (excludeCategorySlug && c.slug === excludeCategorySlug) return false;
    if (intent === "sfw") return !c.is_adult;
    if (intent === "adult") return c.is_adult;
    return true;
  });

  const sfwCats = filteredCats.filter((c) => !c.is_adult).slice(0, 8);
  const adultCats = filteredCats.filter((c) => c.is_adult).slice(0, 6);

  const filteredChannels = (channels ?? [])
    .filter((c) => (excludeChannelSlug ? c.slug !== excludeChannelSlug : true))
    .filter((c) => (excludeCategorySlug ? c.category?.slug !== excludeCategorySlug : true))
    .slice(0, 8);

  return (
    <section className="mt-16 rounded-2xl border border-border bg-secondary/20 p-6 sm:p-8">
      <div className="flex items-center gap-2">
        <Compass className="h-5 w-5 text-primary" />
        <h2 className="font-display text-xl font-bold">{title}</h2>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{intro}</p>

      {(intent === "sfw" || intent === "mixed") && sfwCats.length > 0 && (
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Categorias populares
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {sfwCats.map((c) => (
              <CatChip key={c.slug} c={c} />
            ))}
          </div>
        </div>
      )}

      {(intent === "adult" || intent === "mixed") && adultCats.length > 0 && (
        <div className="mt-5">
          <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-adult">
            <Flame className="h-3 w-3" /> Categorias +18
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {adultCats.map((c) => (
              <CatChip key={c.slug} c={c} adult />
            ))}
          </div>
        </div>
      )}

      {filteredChannels.length > 0 && (
        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {intent === "adult" ? "Canais +18 em destaque" : "Canais em destaque"}
          </p>
          <ul className="mt-2 grid min-w-0 grid-cols-1 gap-1.5 sm:grid-cols-2">
            {filteredChannels.map((ch) => (
              <li key={ch.slug} className="min-w-0">
                <Link
                  to="/canal/$slug"
                  params={{ slug: ch.slug }}
                  className="group inline-flex w-full min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-foreground/90 hover:bg-background hover:text-primary"
                >
                  <Send className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-primary" />
                  <span className="min-w-0 truncate font-medium">{ch.title}</span>
                  {ch.category && (
                    <span className="ml-auto max-w-[50%] shrink-0 truncate text-xs text-muted-foreground">
                      {ch.category.name}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2 border-t border-border/60 pt-4 text-sm">
        <Link to="/categorias" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">
          Todas as categorias
        </Link>
        <Link to="/canais" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">
          Todos os canais
        </Link>
        <Link to="/todos-os-canais" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">
          Índice A-Z completo
        </Link>
        <Link to="/grupos" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">
          Grupos populares
        </Link>
        <Link to="/telegram-vazados" className="rounded-full border border-adult/40 bg-adult/10 px-3 py-1 text-adult hover:border-adult/70">
          Canais +18
        </Link>
        <Link to="/blog" className="rounded-full border border-border bg-background px-3 py-1 hover:border-primary/40">
          Guias no blog
        </Link>
      </div>
    </section>
  );
}

function CatChip({ c, adult = false }: { c: CatRow; adult?: boolean }) {
  const Icon = ((Icons as unknown as Record<string, LucideIcon>)[c.icon || "Hash"] ||
    Icons.Hash) as LucideIcon;
  return (
    <Link
      to="/categoria/$slug"
      params={{ slug: c.slug }}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition ${
        adult
          ? "border-adult/40 bg-adult/10 text-adult hover:border-adult/70"
          : "border-border bg-background hover:border-primary/40 hover:text-primary"
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      {c.name}
    </Link>
  );
}
