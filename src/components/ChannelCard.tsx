import { Link } from "@tanstack/react-router";
import { ThumbsUp, Eye, ExternalLink, Users, Megaphone, Flame } from "lucide-react";

export type ChannelCardData = {
  slug: string;
  title: string;
  description: string;
  type: string;
  votes_up: number;
  views: number;
  is_adult: boolean;
  is_featured?: boolean;
  image_url?: string | null;
  category?: { name: string; slug: string } | null;
};

export function ChannelCard({ c }: { c: ChannelCardData }) {
  const initial = c.title.charAt(0).toUpperCase();
  return (
    <Link
      to="/canal/$slug"
      params={{ slug: c.slug }}
      className="group relative flex flex-col gap-4 rounded-2xl border border-border bg-gradient-card p-5 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-elevated"
    >
      {c.is_featured && (
        <span className="absolute -top-2 right-4 inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-foreground shadow-sm">
          <Flame className="h-3 w-3" /> Destaque
        </span>
      )}
      <div className="flex items-start gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-hero font-display text-xl font-bold text-primary-foreground shadow-sm">
          {c.image_url ? (
            <img src={c.image_url} alt={c.title} className="h-full w-full rounded-2xl object-cover" />
          ) : initial}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-display text-base font-bold">{c.title}</h3>
            {c.is_adult && (
              <span className="shrink-0 rounded-md bg-adult px-1.5 py-0.5 text-[10px] font-bold text-adult-foreground">+18</span>
            )}
          </div>
          {c.category && (
            <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
              {c.type === "group" ? <Users className="h-3 w-3" /> : <Megaphone className="h-3 w-3" />}
              {c.type === "group" ? "Grupo" : "Canal"} · {c.category.name}
            </span>
          )}
        </div>
      </div>
      <p className="line-clamp-2 text-sm text-muted-foreground">{c.description}</p>
      <div className="mt-auto flex items-center justify-between border-t border-border/60 pt-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1"><ThumbsUp className="h-3.5 w-3.5" /> {c.votes_up.toLocaleString("pt-BR")}</span>
          <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {c.views.toLocaleString("pt-BR")}</span>
        </div>
        <span className="inline-flex items-center gap-1 font-medium text-primary group-hover:gap-1.5 transition-all">
          Ver detalhes <ExternalLink className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}
