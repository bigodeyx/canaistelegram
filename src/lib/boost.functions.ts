import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const SITE_URL = "https://telegruposbrasil.com";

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
      .select("id, title, user_id, status")
      .eq("id", data.channelId)
      .maybeSingle();
    if (error || !channel) throw new Error("Canal não encontrado");
    if (channel.user_id !== userId) throw new Error("Você não pode impulsionar este item");
    if (channel.status === "rejected") {
      throw new Error("Este item foi reprovado. Corrija e reenvie para análise antes de impulsionar.");
    }

    const { createPixTransaction, expireStaleOrders, BOOST_PRICE_CENTS, BOOST_DAYS } = await import("./boost.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    await expireStaleOrders();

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

    // The database forces every new order to start unpaid, whatever is sent here.
    const { data: boost, error: insertError } = await supabaseAdmin
      .from("boosts")
      .insert({
        channel_id: channel.id,
        user_id: userId,
        amount_cents: BOOST_PRICE_CENTS,
        days: BOOST_DAYS,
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
    // Read as the signed-in user: only the owner (or an admin) finds the order.
    const { data: boost } = await context.supabase
      .from("boosts")
      .select("id, status, transaction_hash, channel_id")
      .eq("id", data.boostId)
      .maybeSingle();
    if (!boost) throw new Error("Pedido não encontrado");

    let status = boost.status;
    if ((status === "pending" || status === "expired") && boost.transaction_hash) {
      const { confirmBoostByHash } = await import("./boost.server");
      const confirmed = await confirmBoostByHash(boost.transaction_hash);
      if (confirmed !== "not_found") status = confirmed;
    }
    if (status !== "paid") return { status: "pending" as const, live: false };

    const { data: channel } = await context.supabase
      .from("channels")
      .select("status")
      .eq("id", boost.channel_id)
      .maybeSingle();
    // live: the group is approved, so the paid days are already running.
    return { status: "paid" as const, live: channel?.status === "approved" };
  });

/** Admin: re-reads an unpaid order at the gateway (late payments, missed notices). */
export const adminVerifyBoostPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ boostId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Apenas administradores");
    const { data: boost } = await context.supabase
      .from("boosts")
      .select("transaction_hash")
      .eq("id", data.boostId)
      .maybeSingle();
    if (!boost?.transaction_hash) throw new Error("Pedido sem transação para consultar");
    const { confirmBoostByHash } = await import("./boost.server");
    return { status: await confirmBoostByHash(boost.transaction_hash) };
  });
