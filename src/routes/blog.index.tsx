import { createFileRoute, Link } from "@tanstack/react-router";
import { ARTICLES } from "@/lib/articles";
import { RelatedLinksHub } from "@/components/RelatedLinksHub";
import { Calendar, Clock, ArrowRight } from "lucide-react";

const BASE = "https://www.telegruposbrasil.com";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Blog CanaisTelegram — Guias, Tutoriais e Dicas do Telegram" },
      {
        name: "description",
        content:
          "Artigos, guias e tutoriais sobre Telegram: melhores canais, como criar grupos, dicas de divulgação e novidades de 2026.",
      },
      { property: "og:title", content: "Blog CanaisTelegram — Guias e Tutoriais do Telegram" },
      { property: "og:description", content: "Tutoriais, guias e listas dos melhores canais e grupos do Telegram em 2026." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: `${BASE}/blog` },
    ],
    links: [{ rel: "canonical", href: `${BASE}/blog` }],
  }),
  component: BlogIndex,
});

function BlogIndex() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="text-center">
        <span className="inline-block rounded-full bg-secondary px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Blog
        </span>
        <h1 className="mt-4 font-display text-4xl font-bold sm:text-5xl">Guias e tutoriais do Telegram</h1>
        <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
          Dicas práticas, comparativos e listas atualizadas para você aproveitar o melhor do Telegram em 2026.
        </p>
      </header>

      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {ARTICLES.map((a) => (
          <Link
            key={a.slug}
            to="/blog/$slug"
            params={{ slug: a.slug }}
            className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-gradient-card p-6 transition hover:shadow-elevated"
          >
            <span className="self-start rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              {a.category}
            </span>
            <h2 className="mt-3 font-display text-xl font-bold leading-tight group-hover:text-primary">{a.title}</h2>
            <p className="mt-2 flex-1 text-sm text-muted-foreground">{a.excerpt}</p>
            <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {new Date(a.publishedAt).toLocaleDateString("pt-BR")}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" /> {a.readingMinutes} min
              </span>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
              Ler artigo <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </div>

      <RelatedLinksHub
        intent="mixed"
        title="Do blog para os canais"
        intro="Complemente a leitura com categorias e canais em alta no CanaisTelegram."
      />
    </div>
  );
}
