import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";

import appCss from "../styles.css?url";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Toaster } from "sonner";
import { AuthProvider } from "@/hooks/useAuth";
import { TelegramConversionTracker } from "@/components/TelegramConversionTracker";

function NotFoundComponent() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl font-bold">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">A página que você procura não existe ou foi movida.</p>
        <Link to="/" className="mt-6 inline-flex items-center justify-center rounded-xl bg-gradient-hero px-5 py-2.5 text-sm font-semibold text-primary-foreground">
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    const tag = document.createElement("meta");
    tag.name = "robots";
    tag.content = "noindex, nofollow";
    document.head.appendChild(tag);
    return () => { tag.remove(); };
  }, []);
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-xl font-semibold">Algo deu errado</h1>
        <p className="mt-2 text-sm text-muted-foreground">Tente novamente em instantes.</p>
        <button
          onClick={() => { router.invalidate(); reset(); }}
          className="mt-6 rounded-xl bg-gradient-hero px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Tentar novamente
        </button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "CanaisTelegram — Canais e Grupos do Telegram | Diretório" },
      { name: "description", content: "Descubra e cadastre os melhores canais e grupos do Telegram do Brasil. Diretório gratuito com milhares de comunidades organizadas por categoria." },
      { name: "author", content: "CanaisTelegram" },
      { property: "og:site_name", content: "CanaisTelegram" },
      { property: "og:title", content: "CanaisTelegram — Canais e Grupos do Telegram | Diretório" },
      { property: "og:description", content: "Descubra e cadastre os melhores canais e grupos do Telegram do Brasil. Diretório gratuito com milhares de comunidades organizadas por categoria." },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "pt_BR" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "CanaisTelegram — Canais e Grupos do Telegram | Diretório" },
      { name: "twitter:description", content: "Descubra e cadastre os melhores canais e grupos do Telegram do Brasil. Diretório gratuito com milhares de comunidades organizadas por categoria." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/bd6f4165-d2ab-40d7-8348-891a199ca9c0/id-preview-dceb3020--f3d133b2-d810-4e1a-b9fc-05b9ab374d9f.lovable.app-1778517475065.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/bd6f4165-d2ab-40d7-8348-891a199ca9c0/id-preview-dceb3020--f3d133b2-d810-4e1a-b9fc-05b9ab374d9f.lovable.app-1778517475065.png" },
      { name: "google-site-verification", content: "ztAs3wVllGMB_cod3BbUV_ADC1NwVHpPshIiDgRO8mQ" },
      { name: "google-site-verification", content: "0qxIdMa-3WSW5W6bRhjAqdNy4402jPqhGVhv5R7MJSE" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" },
      { rel: "icon", type: "image/png", href: "/favicon.png", sizes: "64x64" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
    ],
    scripts: [
      {
        src: "https://www.googletagmanager.com/gtag/js?id=AW-18297226684",
        async: true,
      },
      {
        children:
          "window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments);};window.gtag('js',new Date());window.gtag('config','AW-18297226684');",
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": "https://www.telegruposbrasil.com/#organization",
              name: "CanaisTelegram",
              url: "https://www.telegruposbrasil.com/",
              logo: "https://www.telegruposbrasil.com/favicon.png",
            },
            {
              "@type": "WebSite",
              "@id": "https://www.telegruposbrasil.com/#website",
              url: "https://www.telegruposbrasil.com/",
              name: "CanaisTelegram",
              description: "Diretório brasileiro de canais e grupos do Telegram.",
              inLanguage: "pt-BR",
              publisher: { "@id": "https://www.telegruposbrasil.com/#organization" },
              potentialAction: {
                "@type": "SearchAction",
                target: "https://www.telegruposbrasil.com/categorias?q={search_term_string}",
                "query-input": "required name=search_term_string",
              },
            },
          ],
        }),
      },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head><HeadContent /></head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <div className="flex min-h-screen flex-col">
          <Header />
          <main className="flex-1"><Outlet /></main>
          <Footer />
        </div>
        <Toaster position="top-center" richColors />
        <TelegramConversionTracker />
      </AuthProvider>
    </QueryClientProvider>
  );
}
