import { Link } from "@tanstack/react-router";
import * as Icons from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type CategoryCardData = {
  slug: string;
  name: string;
  icon: string | null;
  is_adult: boolean;
  count?: number;
};

export function CategoryCard({ c }: { c: CategoryCardData }) {
  const Icon = ((Icons as unknown as Record<string, LucideIcon>)[c.icon || "Hash"] || Icons.Hash) as LucideIcon;
  return (
    <Link
      to="/categoria/$slug"
      params={{ slug: c.slug }}
      className={`group relative flex items-center gap-3 rounded-2xl border p-4 transition hover:-translate-y-0.5 hover:shadow-elevated ${
        c.is_adult
          ? "border-adult/30 bg-adult/5 hover:border-adult/60"
          : "border-border bg-card hover:border-primary/40"
      }`}
    >
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${c.is_adult ? "bg-adult text-adult-foreground" : "bg-gradient-hero text-primary-foreground"}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate font-semibold">{c.name}</p>
          {c.is_adult && (
            <span aria-label="Conteúdo adulto" className="leading-none text-adult font-bold tracking-tighter">•••</span>
          )}
        </div>
        {typeof c.count === "number" && (
          <p className="text-xs text-muted-foreground">{c.count} {c.count === 1 ? "canal" : "canais"}</p>
        )}
      </div>
    </Link>
  );
}
