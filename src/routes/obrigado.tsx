import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { CheckCircle2 } from "lucide-react";
import { TELEGRAM_CONVERSION_SEND_TO } from "@/lib/analytics";

export const Route = createFileRoute("/obrigado")({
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
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    if (typeof window.gtag === "function") {
      window.gtag("event", "conversion", {
        send_to: TELEGRAM_CONVERSION_SEND_TO,
        transport_type: "beacon",
      });
    }
  }, []);

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="max-w-md text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-primary" aria-hidden />
        <h1 className="mt-6 font-display text-3xl font-bold">Obrigado pela sua compra!</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Seu pagamento foi confirmado. Se você ainda não recebeu o acesso, volte ao
          nosso bot no Telegram para retirar o seu produto.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center justify-center rounded-xl bg-gradient-hero px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}
