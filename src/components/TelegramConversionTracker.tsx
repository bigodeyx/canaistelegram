import { useEffect } from "react";
import { isTelegramUrl, trackTelegramClick } from "@/lib/analytics";

/**
 * Ouve cliques em qualquer link que leve ao Telegram e dispara a conversão
 * do Google Ads. Não altera o comportamento do link.
 */
export function TelegramConversionTracker() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!isTelegramUrl(href)) return;
      trackTelegramClick({ destinationUrl: anchor.href });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
