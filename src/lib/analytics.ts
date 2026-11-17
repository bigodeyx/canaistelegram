type Gtag = (
  command: "event" | "js" | "config",
  eventNameOrTarget: string | Date,
  parameters?: Record<string, unknown>,
) => void;

declare global {
  interface Window {
    gtag?: Gtag;
    dataLayer?: unknown[];
  }
}

export const TELEGRAM_CONVERSION_SEND_TO = "AW-18297226684/DXY0CJ2Uod4cELyL5pRE";

const TELEGRAM_HOSTS = ["t.me", "telegram.me", "telegram.dog", "www.t.me", "www.telegram.me"];

export function isTelegramUrl(url: string | null | undefined) {
  if (!url) return false;
  try {
    const parsed = new URL(url, typeof window !== "undefined" ? window.location.href : "https://example.com");
    return TELEGRAM_HOSTS.includes(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

type TelegramClickDetails = {
  slug?: string;
  type?: string;
  category?: string;
  destinationUrl: string;
};

export function trackTelegramClick({
  slug,
  type,
  category,
  destinationUrl,
}: TelegramClickDetails) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;

  // Evento auxiliar para relatórios (a conversão do Google Ads
  // dispara também no clique em "Entrar no grupo/canal")
  window.gtag("event", "telegram_click", {
    channel_slug: slug,
    channel_type: type,
    channel_category: category,
    destination_url: destinationUrl,
    transport_type: "beacon",
  });
}

type JoinConversionDetails = {
  slug?: string;
  type?: string;
  category?: string;
};

// Conversão do Google Ads disparada quando a pessoa clica em
// "Entrar no grupo/canal" — sinal de interesse, não de venda.
export function trackTelegramJoinConversion({
  slug,
  type,
  category,
}: JoinConversionDetails = {}) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;

  window.gtag("event", "conversion", {
    send_to: TELEGRAM_CONVERSION_SEND_TO,
    channel_slug: slug,
    channel_type: type,
    channel_category: category,
    transport_type: "beacon",
  });
}
