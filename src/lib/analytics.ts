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

  // Conversão do Google Ads
  window.gtag("event", "conversion", {
    send_to: TELEGRAM_CONVERSION_SEND_TO,
    transport_type: "beacon",
  });

  // Evento auxiliar para relatórios
  window.gtag("event", "telegram_click", {
    channel_slug: slug,
    channel_type: type,
    channel_category: category,
    destination_url: destinationUrl,
    transport_type: "beacon",
  });
}
