import { createFileRoute } from "@tanstack/react-router";
import { RouteLoadError } from "@/components/RouteLoadError";
import {
  AllChannelsIndex,
  loadIndexPage,
  ALL_BASE,
} from "@/components/AllChannelsIndex";

const TITLE = "Todos os Canais e Grupos do Telegram — Índice Completo";
const DESCRIPTION =
  "Índice completo com todos os canais e grupos do Telegram do diretório, em ordem alfabética e por categoria. Navegue por todas as páginas e entre grátis.";

export const Route = createFileRoute("/todos-os-canais/")({
  loader: () => loadIndexPage(1),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: ALL_BASE },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
    ],
    links: [{ rel: "canonical", href: ALL_BASE }],
  }),
  component: () => {
    const d = Route.useLoaderData();
    return <AllChannelsIndex {...d} />;
  },
  errorComponent: RouteLoadError,
});
