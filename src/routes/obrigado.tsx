import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useRef } from "react";
import { CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { TELEGRAM_CONVERSION_SEND_TO } from "@/lib/analytics";
import { THANK_YOU_DEFAULTS } from "@/lib/thank-you";

export const Route = createFileRoute("/obrigado")({
  validateSearch: (s: Record<string, unknown>) => ({ preview: s.preview === "1" || s.preview === 1 ? "1" : undefined }),
  head: () => ({
    meta: [
      { title: "Obrigado pela compra — GruposTelegram" },
      { name: "description", content: "Compra confirmada. Obrigado por adquirir nosso produto." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ObrigadoPage,
});

function ObrigadoPage() {
  const { preview } = Route.useSearch();
  const fired = useRef(false);
  const { data } = useQuery({
    queryKey: ["thank-you-page"],
    queryFn: async () => {
      const { data } = await supabase.from("thank_you_page").select("*").eq("id", 1).maybeSingle();
      return data;
    },
  });
  const s = data ?? THANK_YOU_DEFAULTS;

  const fireConversion = () => {
    // Admin preview (?preview=1) must not count as a sale.
    if (fired.current || preview) return;
    if (typeof window.gtag !== "function") return;
    fired.current = true;
    window.gtag("event", "conversion", {
      send_to: TELEGRAM_CONVERSION_SEND_TO,
      transport_type: "beacon",
    });
  };

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-primary" aria-hidden />
        <h1 className="mt-6 font-display text-3xl font-bold">{s.title}</h1>
        <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">{s.message}</p>
        <div className="mt-8 flex flex-col items-center gap-3">
          {s.button_url && /^https:\/\//i.test(s.button_url) && (
            <a
              href={s.button_url}
              rel="noopener"
              onClick={fireConversion}
              className="inline-flex items-center justify-center rounded-xl bg-gradient-hero px-6 py-3 text-sm font-semibold text-primary-foreground"
            >
              {s.button_label}
            </a>
          )}
          <Link to="/" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  );
}
