import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/webhooks/wolfpay")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let payload: any = null;
        try {
          payload = await request.json();
        } catch {
          return new Response("Invalid payload", { status: 400 });
        }

        const hash: unknown =
          payload?.paymentId ?? payload?.payment_id ?? payload?.id ??
          payload?.data?.paymentId ?? payload?.data?.payment_id ?? payload?.data?.id ??
          payload?.data?.payment?.paymentId ?? payload?.data?.payment?.payment_id ?? payload?.data?.payment?.id ??
          payload?.transaction_hash ?? payload?.hash ?? payload?.data?.hash;
        if (typeof hash !== "string" || hash.length < 4 || hash.length > 200) {
          return new Response("Missing transaction hash", { status: 400 });
        }

        // The notice carries no verifiable signature, so nothing in it is trusted:
        // it only names a transaction, which is re-read at the gateway with our own
        // credentials and matched against the order's amount before anything changes.
        // The answer never says whether the order exists or what state it is in.
        try {
          const { confirmBoostByHash } = await import("@/lib/boost.server");
          await confirmBoostByHash(hash);
        } catch {
          console.error("webhook: não foi possível processar o aviso de pagamento");
          return new Response("Temporarily unavailable", { status: 503 });
        }
        return Response.json({ ok: true });
      },
    },
  },
});
