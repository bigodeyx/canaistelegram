import { createFileRoute, notFound } from "@tanstack/react-router";
import {
  AllChannelsIndex,
  loadIndexPage,
  pageUrl,
} from "@/components/AllChannelsIndex";

export const Route = createFileRoute("/todos-os-canais/pagina/$page")({
  loader: async ({ params }) => {
    const page = Number(params.page);
    if (!Number.isInteger(page) || page < 2) throw notFound();
    const data = await loadIndexPage(page);
    if (data.rows.length === 0) throw notFound();
    return data;
  },
  head: ({ params }) => {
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
});
