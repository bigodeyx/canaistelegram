import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ARTICLES } from "@/lib/articles";

const BASE = "https://www.canaistelegram.online";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const staticUrls = ["/", "/grupos", "/canais", "/telegram-vazados", "/categorias", "/enviar", "/sobre", "/blog"];

        const [{ data: channels }, { data: cats }] = await Promise.all([
          supabase
            .from("channels")
            .select("slug,updated_at,is_adult")
            .eq("status", "approved")
            .order("updated_at", { ascending: false })
            .limit(5000),
          supabase.from("categories").select("slug"),
        ]);

        const urls: string[] = [];
        for (const path of staticUrls) {
          urls.push(`<url><loc>${BASE}${path}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`);
        }
        for (const c of cats || []) {
          urls.push(`<url><loc>${BASE}/categoria/${c.slug}</loc><changefreq>daily</changefreq><priority>0.7</priority></url>`);
        }
        for (const a of ARTICLES) {
          urls.push(`<url><loc>${BASE}/blog/${a.slug}</loc><lastmod>${new Date(a.updatedAt).toISOString()}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`);
        }
        for (const ch of channels || []) {
          if (ch.is_adult) continue;
          const lastmod = ch.updated_at ? new Date(ch.updated_at).toISOString() : new Date().toISOString();
          urls.push(`<url><loc>${BASE}/canal/${ch.slug}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.6</priority></url>`);
        }

        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
