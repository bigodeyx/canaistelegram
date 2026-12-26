import { Link } from "@tanstack/react-router";
import { Eye, Send, ThumbsUp } from "lucide-react";
import { isHighlighted } from "@/lib/highlight";
import { cardImageAttributes } from "@/lib/card-image-policy";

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

type DisplayCardData = Omit<ChannelCardData, "description" | "type"> &
  Partial<Pick<ChannelCardData, "description" | "type">>;

export function ChannelCard({ c, priorityImage = false }: { c: DisplayCardData; priorityImage?: boolean }) {
  return (
    <div className="group channel-card hover:-translate-y-0.5 hover:shadow-elevated">
      {/* Featured ribbon */}
      {isHighlighted(c) && (
        <div className="channel-card-ribbon">
          Plus
        </div>
      )}

      {/* Image / Telegram fallback */}
      <Link
        to="/canal/$slug"
        params={{ slug: c.slug }}
        className="channel-card-cover bg-gradient-hero"
      >
        {c.image_url ? (
          <img
            src={c.image_url}
            alt={c.title}
            {...cardImageAttributes(priorityImage)}
            className="channel-card-img group-hover:scale-105"
          />
        ) : (
          <div className="channel-card-placeholder bg-gradient-hero">
            <Send className="h-16 w-16 text-primary-foreground/90" strokeWidth={1.5} />
          </div>
        )}
        {c.is_adult && (
          <span className="channel-card-adult">
            +18
          </span>
        )}
      </Link>

      {/* Body */}
      <div className="channel-card-body">
        <h3 className="channel-card-title">
          {c.title}
        </h3>
        {c.category && (
          <p className="channel-card-category">{c.category.name}</p>
        )}
        <p className="channel-card-stats">
          <span className="channel-card-stat" title="Votos no diretório">
            <ThumbsUp className="h-3 w-3" aria-hidden /> {c.votes_up ?? 0}
          </span>
          <span className="channel-card-stat" title="Visitas no site">
            <Eye className="h-3 w-3" aria-hidden /> {c.views ?? 0}
          </span>
        </p>
      </div>

      {/* CTA */}
      <div className="channel-card-actions">
        <Link
          to="/canal/$slug"
          params={{ slug: c.slug }}
          className="channel-card-cta hover:opacity-90"
        >
          Entrar
        </Link>
      </div>
    </div>
  );
}
