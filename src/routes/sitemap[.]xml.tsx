import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ARTICLES } from "@/lib/articles";
import { LANDINGS } from "@/lib/landings";
import { buildSitemapXml, type SitemapChannel } from "@/lib/sitemap";
import { PAGE_SIZE } from "@/components/AllChannelsIndex";

const BASE = "https://telegruposbrasil.com";
const BLOCK = 1000;

// Reads every approved group in blocks, so the list is complete past the 1,000-row response cap.
async function loadApprovedChannels(): Promise<SitemapChannel[]> {
  const all: SitemapChannel[] = [];
  for (let from = 0; ; from += BLOCK) {
    const { data, error } = await supabase
      .from("channels")
      .select("slug,updated_at")
      .eq("status", "approved")
      .order("updated_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, from + BLOCK - 1);
    if (error) throw error;
    all.push(...(data ?? []));
    if (!data || data.length < BLOCK) return all;
  }
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const [channels, cats] = await Promise.all([
            loadApprovedChannels(),
            supabase.from("categories").select("slug").then(({ data, error }) => {
              if (error) throw error;
              return data ?? [];
            }),
          ]);
          const xml = buildSitemapXml({
            base: BASE,
            channels,
            categorySlugs: cats.map((c) => c.slug),
            landingSlugs: LANDINGS.map((l) => l.slug),
            articles: ARTICLES.map((a) => ({ slug: a.slug, updatedAt: a.updatedAt })),
            indexPageSize: PAGE_SIZE,
          });
          return new Response(xml, {
            headers: {
              "Content-Type": "application/xml; charset=utf-8",
              "Cache-Control": "public, max-age=3600",
            },
          });
        } catch (error) {
          // Never serve a partial sitemap: search engines would read it as pages removed.
          console.error("sitemap failed", error);
          return new Response("Sitemap temporarily unavailable", {
            status: 503,
            headers: { "Retry-After": "300", "Cache-Control": "no-store" },
          });
        }
      },
    },
  },
});
