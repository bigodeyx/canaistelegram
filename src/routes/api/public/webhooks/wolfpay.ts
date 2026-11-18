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
        if (typeof hash !== "string" || hash.length < 4) {
          return new Response("Missing transaction hash", { status: 400 });
        }

        // Never trust the webhook body: re-check the payment with WiinPay.
        const { activateBoostByHash } = await import("@/lib/boost.server");
        const activated = await activateBoostByHash(hash);
        return Response.json({ ok: true, activated });
      },
    },
  },
});
