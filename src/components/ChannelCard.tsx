import { Link } from "@tanstack/react-router";
import { Eye, Send, ThumbsUp } from "lucide-react";
import { isHighlighted } from "@/lib/highlight";

export type ChannelCardData = {
  slug: string;
  title: string;
  description: string;
  type: string;
  votes_up: number;
  views: number;
  is_adult: boolean;
  is_featured?: boolean;
  is_editorial?: boolean;
  featured_until?: string | null;
  image_url?: string | null;
  category?: { name: string; slug: string } | null;
};

export function ChannelCard({ c }: { c: ChannelCardData }) {
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-elevated">
      {/* Featured ribbon */}
      {isHighlighted(c) && (
        <div className="pointer-events-none absolute -right-10 top-4 z-10 w-36 rotate-45 bg-primary py-1 text-center text-[11px] font-bold uppercase tracking-wider text-primary-foreground shadow-md">
          Plus
        </div>
      )}

      {/* Image / Telegram fallback */}
      <Link
        to="/canal/$slug"
        params={{ slug: c.slug }}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-gradient-hero"
      >
        {c.image_url ? (
          <img
            src={c.image_url}
            alt={c.title}
            loading="lazy"
            className="h-full w-full object-cover transition group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-hero">
            <Send className="h-16 w-16 text-primary-foreground/90" strokeWidth={1.5} />
          </div>
        )}
        {c.is_adult && (
          <span className="absolute left-2 top-2 rounded-md bg-adult px-1.5 py-0.5 text-[10px] font-bold text-adult-foreground shadow">
            +18
          </span>
        )}
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col items-center gap-1 px-4 pt-4 pb-3 text-center">
        <h3 className="line-clamp-1 font-display text-sm font-bold uppercase tracking-wide">
          {c.title}
        </h3>
        {c.category && (
          <p className="text-xs text-muted-foreground">{c.category.name}</p>
        )}
        <p className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1" title="Votos no diretório">
            <ThumbsUp className="h-3 w-3" aria-hidden /> {c.votes_up ?? 0}
          </span>
          <span className="inline-flex items-center gap-1" title="Visitas no site">
            <Eye className="h-3 w-3" aria-hidden /> {c.views ?? 0}
          </span>
        </p>
      </div>

      {/* CTA */}
      <div className="px-3 pb-3">
        <Link
          to="/canal/$slug"
          params={{ slug: c.slug }}
          className="block w-full rounded-md bg-primary py-2.5 text-center text-sm font-bold uppercase tracking-wider text-primary-foreground transition hover:opacity-90"
        >
          Entrar
        </Link>
      </div>
    </div>
  );
}
