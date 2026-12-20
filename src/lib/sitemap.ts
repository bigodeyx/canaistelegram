// Pure sitemap builder: only public, canonical, existing pages, each listed once.

export type SitemapChannel = { slug: string; content_updated_at: string | null };
export type SitemapInput = {
  base: string;
  channels: SitemapChannel[]; // approved only
  categorySlugs: string[];
  landingSlugs: string[];
  articles: Array<{ slug: string; updatedAt: string }>;
  indexPageSize: number;
};

export const SITEMAP_STATIC_PAGES: Array<{ path: string; priority: string; changefreq: string }> = [
  { path: "/", priority: "1.0", changefreq: "daily" },
  { path: "/grupos", priority: "0.9", changefreq: "daily" },
  { path: "/grupos-telegram-brasil", priority: "0.9", changefreq: "daily" },
  { path: "/canais", priority: "0.9", changefreq: "daily" },
  { path: "/categorias", priority: "0.9", changefreq: "weekly" },
  { path: "/telegram-vazados", priority: "0.8", changefreq: "daily" },
  { path: "/blog", priority: "0.7", changefreq: "weekly" },
  { path: "/enviar", priority: "0.5", changefreq: "monthly" },
  { path: "/sobre", priority: "0.4", changefreq: "monthly" },
];

export type SitemapEntry = { loc: string; lastmod?: string; changefreq: string; priority: string };

export function buildSitemapEntries(input: SitemapInput): SitemapEntry[] {
  const { base } = input;
  const entries: SitemapEntry[] = [];
  const seen = new Set<string>();
  const add = (path: string, changefreq: string, priority: string, lastmod?: string | null) => {
    const loc = `${base}${path}`;
    if (seen.has(loc)) return;
    seen.add(loc);
    entries.push(lastmod ? { loc, lastmod, changefreq, priority } : { loc, changefreq, priority });
  };

  const channelSlugs = new Set(input.channels.map((c) => c.slug));
  const totalPages = Math.max(1, Math.ceil(channelSlugs.size / input.indexPageSize));
  add("/todos-os-canais", "daily", "0.8");
  for (let p = 2; p <= totalPages; p++) add(`/todos-os-canais/pagina/${p}`, "daily", "0.6");
  for (const slug of input.landingSlugs) add(`/${slug}`, "daily", "0.8");
  for (const s of SITEMAP_STATIC_PAGES) add(s.path, s.changefreq, s.priority);
  for (const slug of input.categorySlugs) {
    add(`/categoria/${slug}`, "daily", "0.7");
    add(`/grupos-telegram/${slug}`, "daily", "0.7");
    add(`/melhores-canais/${slug}`, "daily", "0.7");
  }
  for (const a of input.articles) add(`/blog/${a.slug}`, "monthly", "0.7", new Date(a.updatedAt).toISOString());
  for (const ch of input.channels) {
    add(`/canal/${ch.slug}`, "weekly", "0.6", validLastmod(ch.content_updated_at));
  }
  return entries;
}

export function buildSitemapXml(input: SitemapInput): string {
  const urls = buildSitemapEntries(input).map(
    (e) =>
      `<url><loc>${e.loc}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ""}<changefreq>${e.changefreq}</changefreq><priority>${e.priority}</priority></url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
}

// Unknown or invalid dates are omitted instead of inventing a last modification.
function validLastmod(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}
