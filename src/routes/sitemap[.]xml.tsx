import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ARTICLES } from "@/lib/articles";
import { LANDINGS } from "@/lib/landings";
import { buildSitemapXml, type SitemapChannel } from "@/lib/sitemap";
import { readSitemapChannels } from "@/lib/sitemap-channels";
import { PAGE_SIZE } from "@/components/AllChannelsIndex";

const BASE = "https://telegruposbrasil.com";
// Select only public URL fields; do not depend on activity timestamps.
async function loadApprovedChannels(): Promise<SitemapChannel[]> {
  return readSitemapChannels(async (cursor, includeLastmod, limit) => {
    if (includeLastmod) {
      let query = supabase
        .from("channels")
        .select("id,slug,content_updated_at")
        .eq("status", "approved")
        .order("id", { ascending: true })
        .limit(limit);
      if (cursor !== null) query = query.gt("id", cursor);
      const { data, error } = await query;
      return { data, error };
    }
    // Only called by the loader when the new column is not yet available.
    let query = supabase
      .from("channels")
      .select("id,slug")
      .eq("status", "approved")
      .order("id", { ascending: true })
      .limit(limit);
    if (cursor !== null) query = query.gt("id", cursor);
    const { data, error } = await query;
    return {
      data: data?.map((row) => ({ ...row, content_updated_at: null })) ?? null,
      error,
    };
  });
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
