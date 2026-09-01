import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const SITE_URL = "https://www.canaistelegram.online";

const createSchema = z.object({
  channelId: z.string().uuid(),
  name: z.string().trim().min(3).max(120),
  email: z.string().trim().email().max(200),
  document: z.string().trim().min(11).max(20),
  phone: z.string().trim().min(10).max(20),
});

export const createBoostCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => createSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: channel, error } = await supabase
      .from("channels")
      .select("id, title, user_id")
      .eq("id", data.channelId)
      .maybeSingle();
    if (error || !channel) throw new Error("Canal não encontrado");
    if (channel.user_id !== userId) throw new Error("Você não pode impulsionar este item");

    const { createPixTransaction, BOOST_PRICE_CENTS, BOOST_DAYS } = await import("./boost.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const pix = await createPixTransaction({
      amountCents: BOOST_PRICE_CENTS,
      title: `Impulsionamento: ${channel.title}`.slice(0, 120),
      postbackUrl: `${SITE_URL}/api/public/webhooks/wolfpay`,
      customer: {
        name: data.name,
        email: data.email,
        document: data.document,
        phone: data.phone,
      },
    });

    const { data: boost, error: insertError } = await supabaseAdmin
      .from("boosts")
      .insert({
        channel_id: channel.id,
        user_id: userId,
        amount_cents: BOOST_PRICE_CENTS,
        days: BOOST_DAYS,
        status: "pending",
        transaction_hash: pix.transactionHash,
        pix_code: pix.pixCode,
        pix_qr_code: pix.pixQrCode,
      })
      .select("id")
      .single();
    if (insertError) throw new Error("Não foi possível registrar o impulsionamento");

    return {
      boostId: boost.id,
      transactionHash: pix.transactionHash,
      pixCode: pix.pixCode,
      pixQrCode: pix.pixQrCode,
      amountCents: BOOST_PRICE_CENTS,
      days: BOOST_DAYS,
    };
  });

export const checkBoostStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ boostId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: boost } = await context.supabase
      .from("boosts")
      .select("id, status, transaction_hash")
      .eq("id", data.boostId)
      .maybeSingle();
    if (!boost) throw new Error("Pedido não encontrado");
    if (boost.status === "paid") return { status: "paid" as const };

    if (boost.transaction_hash) {
      const { activateBoostByHash } = await import("./boost.server");
      const paid = await activateBoostByHash(boost.transaction_hash);
      if (paid) return { status: "paid" as const };
    }
    return { status: "pending" as const };
  });
