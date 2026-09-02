import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ARTICLES } from "@/lib/articles";
import { LANDINGS } from "@/lib/landings";

const BASE = "https://www.canaistelegram.online";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const staticUrls: Array<{ path: string; priority: string; changefreq: string }> = [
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

        const [{ data: channels, count }, { data: cats }] = await Promise.all([
          supabase
            .from("channels")
            .select("slug,updated_at", { count: "exact" })
            .eq("status", "approved")
            .order("updated_at", { ascending: false })
            .limit(5000),
          supabase.from("categories").select("slug"),
        ]);

        const urls: string[] = [];

        const totalPages = Math.max(1, Math.ceil((count ?? (channels?.length ?? 0)) / 100));
        urls.push(`<url><loc>${BASE}/todos-os-canais</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`);
        for (let p = 2; p <= totalPages; p++) {
          urls.push(`<url><loc>${BASE}/todos-os-canais/pagina/${p}</loc><changefreq>daily</changefreq><priority>0.6</priority></url>`);
        }
        for (const l of LANDINGS) {
          urls.push(`<url><loc>${BASE}/${l.slug}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`);
        }
        for (const s of staticUrls) {
          urls.push(`<url><loc>${BASE}${s.path}</loc><changefreq>${s.changefreq}</changefreq><priority>${s.priority}</priority></url>`);
        }
        for (const c of cats || []) {
          urls.push(`<url><loc>${BASE}/categoria/${c.slug}</loc><changefreq>daily</changefreq><priority>0.7</priority></url>`);
          urls.push(`<url><loc>${BASE}/grupos-telegram/${c.slug}</loc><changefreq>daily</changefreq><priority>0.7</priority></url>`);
          urls.push(`<url><loc>${BASE}/melhores-canais/${c.slug}</loc><changefreq>daily</changefreq><priority>0.7</priority></url>`);
        }
        for (const a of ARTICLES) {
          urls.push(`<url><loc>${BASE}/blog/${a.slug}</loc><lastmod>${new Date(a.updatedAt).toISOString()}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`);
        }
        for (const ch of channels || []) {
          const lastmod = ch.updated_at ? `<lastmod>${new Date(ch.updated_at).toISOString()}</lastmod>` : "";
          urls.push(`<url><loc>${BASE}/canal/${ch.slug}</loc>${lastmod}<changefreq>weekly</changefreq><priority>0.6</priority></url>`);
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
