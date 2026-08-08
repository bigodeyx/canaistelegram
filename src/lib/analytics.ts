type Gtag = (
  command: "event",
  eventName: string,
  parameters?: Record<string, string | number | boolean | undefined>,
) => void;

declare global {
  interface Window {
    gtag?: Gtag;
    dataLayer?: unknown[];
  }
}

type TelegramClickDetails = {
  slug: string;
  type: string;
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

  window.gtag("event", "telegram_click", {
    channel_slug: slug,
    channel_type: type,
    channel_category: category,
    destination_url: destinationUrl,
    transport_type: "beacon",
  });
}