import { createFileRoute, notFound } from "@tanstack/react-router";
import { fallbackHead, parsePageParam } from "@/lib/page-indexing";
import { RouteLoadError } from "@/components/RouteLoadError";
import {
  AllChannelsIndex,
  loadIndexPage,
  pageUrl,
} from "@/components/AllChannelsIndex";

export const Route = createFileRoute("/todos-os-canais/pagina/$page")({
  loader: async ({ params }) => {
    // Page 1 lives at /todos-os-canais; "02", "2.0" and the like are not pages.
    const page = parsePageParam(params.page);
    if (page === null) throw notFound();
    const data = await loadIndexPage(page);
    if (data.rows.length === 0) throw notFound();
    return data;
  },
  head: ({ params, loaderData, match }) => {
    const fallback = fallbackHead(match.status, !!loaderData, "Página não encontrada | GruposTelegram");
    if (fallback) return fallback;
    const page = Number(params.page);
    const title = `Todos os Canais do Telegram — Página ${page}`;
    const description = `Página ${page} do índice completo de canais e grupos do Telegram do diretório, em ordem alfabética e organizados por categoria.`;
    const url = pageUrl(page);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: () => {
    const d = Route.useLoaderData();
    return <AllChannelsIndex {...d} />;
  },
  errorComponent: RouteLoadError,
});
