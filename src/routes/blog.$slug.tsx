import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ARTICLES, getArticle } from "@/lib/articles";
import { ArrowLeft, Calendar, Clock } from "lucide-react";
import { ArticleContent, type ArticleChannel } from "@/components/blog/ArticleContent";
import { ArticleFAQ } from "@/components/blog/ArticleFAQ";
import { ARTICLE_FAQS, HOWTO_STEPS } from "@/lib/article-faqs";
import { RelatedLinksHub } from "@/components/RelatedLinksHub";
import { supabase } from "@/integrations/supabase/client";
import { fallbackHead } from "@/lib/page-indexing";


const BASE = "https://telegruposbrasil.com";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const article = getArticle(params.slug);
    if (!article) throw notFound();

    const { data } = await supabase
      .from("channels")
      .select("slug,title,description,type,votes_up,views,category:categories(slug,name)")
      .eq("status", "approved")
      .order("votes_up", { ascending: false })
      .order("views", { ascending: false })
      .limit(30);

    const channels: ArticleChannel[] = (data ?? []).map((c: any) => ({
      slug: c.slug,
      title: c.title,
      description: c.description,
      type: c.type,
      votes_up: c.votes_up,
      views: c.views,
      categorySlug: c.category?.slug ?? "",
      categoryName: c.category?.name ?? "",
    }));

    return { article, channels };
  },
  head: ({ params, loaderData, match }) => {
    const fallback = fallbackHead(match.status, !!loaderData, "Artigo não encontrado | CanaisTelegram");
    if (fallback || !loaderData) return fallback ?? {};
    const a = loaderData.article;
    const url = `${BASE}/blog/${params.slug}`;
    const faqs = ARTICLE_FAQS[params.slug] ?? [];
    const scripts: Array<{ type: string; children: string }> = [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: a.title,
          description: a.description,
          datePublished: a.publishedAt,
          dateModified: a.updatedAt,
          author: { "@type": "Organization", name: "CanaisTelegram" },
          publisher: { "@type": "Organization", name: "CanaisTelegram", url: BASE },
          mainEntityOfPage: { "@type": "WebPage", "@id": url },
          articleSection: a.category,
          inLanguage: "pt-BR",
        }),
      },
    ];
    if (faqs.length > 0) {
      scripts.push({
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
        }),
      });
    }
    if (params.slug === "como-criar-canal-telegram-passo-a-passo") {
      scripts.push({
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: "Como criar um canal no Telegram em 2026",
          description: a.description,
          totalTime: "PT30M",
          inLanguage: "pt-BR",
          step: HOWTO_STEPS.map((s, i) => ({
            "@type": "HowToStep",
            position: i + 1,
            name: s.name,
            text: s.text,
          })),
        }),
      });
    }
    return {
      meta: [
        { title: `${a.title} | CanaisTelegram` },
        { name: "description", content: a.description },
        { name: "keywords", content: a.keywords },
        { name: "robots", content: "index,follow,max-image-preview:large" },
        { property: "og:title", content: a.title },
        { property: "og:description", content: a.description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { property: "article:published_time", content: a.publishedAt },
        { property: "article:modified_time", content: a.updatedAt },
        { property: "article:section", content: a.category },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: a.title },
        { name: "twitter:description", content: a.description },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts,
    };

  },
  component: ArticlePage,
  notFoundComponent: () => (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center">
      <h1 className="font-display text-2xl font-bold">Artigo não encontrado</h1>
      <Link to="/blog" className="mt-4 inline-block text-primary hover:underline">Ver todos os artigos</Link>
    </div>
  ),
});

function ArticlePage() {
  const { article, channels } = Route.useLoaderData();
  const related = ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 2);
  const faqs = ARTICLE_FAQS[article.slug] ?? [];


  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <Link to="/blog" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Voltar ao blog
      </Link>

      <header className="mt-6">
        <span className="inline-block rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
          {article.category}
        </span>
        <h1 className="mt-4 font-display text-4xl font-bold leading-tight sm:text-5xl">{article.title}</h1>
        <p className="mt-4 text-lg text-muted-foreground">{article.excerpt}</p>
        <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            {new Date(article.publishedAt).toLocaleDateString("pt-BR", { dateStyle: "long" })}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-4 w-4" /> {article.readingMinutes} min de leitura
          </span>
        </div>
      </header>

      <div className="article-content mt-10 space-y-5 text-base leading-relaxed text-foreground/90 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-foreground [&_h3]:mt-6 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-bold [&_a]:font-medium [&_a]:text-primary [&_a:hover]:underline [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6 [&_strong]:font-semibold [&_strong]:text-foreground [&_code]:rounded [&_code]:bg-secondary [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-sm">
        <ArticleContent slug={article.slug} channels={channels} />
      </div>

      <ArticleFAQ faqs={faqs} />

      <RelatedLinksHub
        intent="mixed"
        title="Canais e categorias relacionadas"
        intro="Aprofunde o tema abrindo direto categorias e canais em destaque do CanaisTelegram."
      />


      <div className="mt-12 rounded-2xl border border-border bg-gradient-card p-6">

        <h3 className="font-display text-lg font-bold">Quer aparecer aqui?</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Cadastre seu canal ou grupo gratuitamente no maior diretório do Telegram em português.
        </p>
        <Link
          to="/enviar"
          className="mt-4 inline-flex rounded-xl bg-gradient-hero px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Cadastrar canal grátis
        </Link>
      </div>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold">Leia também</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {related.map((r) => (
              <Link
                key={r.slug}
                to="/blog/$slug"
                params={{ slug: r.slug }}
                className="rounded-2xl border border-border p-5 transition hover:bg-secondary/50"
              >
                <h3 className="font-display text-base font-bold leading-snug">{r.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{r.excerpt}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
