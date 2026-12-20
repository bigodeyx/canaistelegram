// WiinPay payment API; retain legacy secret names for configured credentials.
const API_BASE = "https://api-v2.wiinpay.com.br";

export const BOOST_PRICE_CENTS = 990;
export const BOOST_DAYS = 30;

function token() {
  const t = process.env["WOLFPAY_API_TOKEN"];
  if (!t) throw new Error("WOLFPAY_API_TOKEN não configurado");
  return t;
}

export type PixResult = {
  transactionHash: string;
  pixCode: string | null;
  pixQrCode: string | null;
  status: string;
  /** Gross amount the payer was charged, in cents; null when the gateway did not say. */
  amountCents: number | null;
  /** Payment method reported by the gateway, upper-cased (Pix is always in reais). */
  paymentType: string | null;
  /** Bank identifier of the settled Pix, unique per payment. */
  reference: string | null;
  raw: unknown;
};

function cents(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
}

function pick(obj: any, paths: string[]): string | null {
  for (const p of paths) {
    const value = p.split(".").reduce<any>((acc, k) => (acc == null ? acc : acc[k]), obj);
    if (typeof value === "string" && value.length > 0) return value;
  }
  return null;
}

export function extractPix(raw: any): PixResult {
  let data = raw?.data ?? raw;
  // payment/list nests the payment object: { data: { message, payment: { ... } } }
  if (data && typeof data === "object" && data.payment && typeof data.payment === "object") {
    data = data.payment;
  }
  const rawStatus =
    (pick(data, ["payment_status", "status", "transaction_status"]) ?? "pending").toLowerCase();
  const status = ["paid", "approved", "completed"].includes(rawStatus) ? "paid" : rawStatus;
  const qrBase64 = pick(data, ["pix.qr_code_base64", "qr_code_base64"]);
  return {
    transactionHash:
      pick(data, ["paymentId", "payment_id", "id", "hash", "transaction_hash", "transaction.hash"]) ??
      (typeof data?.id === "number" ? String(data.id) : ""),
    pixCode: pick(data, [
      "pix.pix_qr_code",
      "pix.qr_code",
      "pix.emv",
      "pix_qr_code",
      "qr_code",
      "pix.copy_paste",
      "pix_code",
      "pixCode",
      "brcode",
    ]),
    pixQrCode:
      pick(data, [
        "pix.pix_qr_code_image",
        "pix.qr_code_image",
        "pix_qr_code_image",
        "qr_code_image",
        "pix.pix_url",
        "pix.image",
      ]) ?? (qrBase64 ? (qrBase64.startsWith("data:") ? qrBase64 : `data:image/png;base64,${qrBase64}`) : null),
    status,
    amountCents: cents(data?.total) ?? cents(data?.amount) ?? null,
    paymentType: pick(data, ["paymentType", "payment_type", "method"])?.toUpperCase() ?? null,
    reference: pick(data, ["endToEndId", "end_to_end_id", "e2eId"]),
    raw: data,
  };
}

export type PaymentCheck =
  | { ok: true; paidCents: number; reference: string | null }
  | { ok: false; reason: "not_paid" | "wrong_transaction" | "wrong_method" | "amount_mismatch" };

/** Decides whether a gateway payment settles one specific order. */
export function verifyPayment(
  tx: PixResult,
  order: { transactionHash: string; amountCents: number },
): PaymentCheck {
  if (tx.status !== "paid") return { ok: false, reason: "not_paid" };
  if (!tx.transactionHash || tx.transactionHash !== order.transactionHash) {
    return { ok: false, reason: "wrong_transaction" };
  }
  // Pix settles only in reais; any other method is not what this order charged.
  if (tx.paymentType !== "PIX") return { ok: false, reason: "wrong_method" };
  if (tx.amountCents !== order.amountCents) return { ok: false, reason: "amount_mismatch" };
  return { ok: true, paidCents: tx.amountCents, reference: tx.reference };
}


export async function createPixTransaction(input: {
  amountCents: number;
  title: string;
  postbackUrl: string;
  customer: { name: string; email: string; document: string; phone: string };
}): Promise<PixResult> {
  const body: Record<string, unknown> = {
    api_key: token(),
    value: input.amountCents / 100,
    name: input.customer.name,
    email: input.customer.email,
    description: input.title,
    webhook_url: input.postbackUrl,
  };

  const res = await fetch(`${API_BASE}/payment/create`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* keep raw text */
  }

  if (!res.ok) {
    console.error("WiinPay create transaction failed", res.status);
    throw new Error(
      "Não foi possível gerar o Pix agora. Tente novamente em instantes.",
    );
  }

  const parsed = extractPix(json);
  if (!parsed.transactionHash || (!parsed.pixCode && !parsed.pixQrCode)) {
    console.error("WiinPay response sem hash");
    throw new Error("Resposta inesperada do gateway de pagamento.");
  }
  return parsed;
}

export async function getTransaction(hash: string): Promise<PixResult | null> {
  const res = await fetch(
    `${API_BASE}/payment/list/${encodeURIComponent(hash)}`,
    { headers: { Accept: "application/json", Authorization: `Bearer ${token()}` } },
  );
  if (!res.ok) {
    console.error("WiinPay get transaction failed", res.status);
    return null;
  }
  return extractPix(await res.json());
}

export type BoostOrderState =
  | "pending" // waiting for the Pix
  | "paid" // paid; the database decides whether days are running or wait for approval
  | "refund_requested"
  | "refunded"
  | "not_found";

/**
 * Re-reads the payment at the gateway and, when it settles the order, records it.
 * The database credits the days in one transaction and never approves a group on
 * payment alone. Safe to call any number of times, from the webhook or from polling.
 */
export async function confirmBoostByHash(hash: string): Promise<BoostOrderState> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: boost, error } = await supabaseAdmin
    .from("boosts")
    .select("id, amount_cents, status")
    .eq("transaction_hash", hash)
    .maybeSingle();
  if (error) throw new Error("Não foi possível consultar o pedido");
  if (!boost) return "not_found";
  if (boost.status !== "pending" && boost.status !== "expired") return boost.status as BoostOrderState;

  const tx = await getTransaction(hash);
  if (!tx) return "pending";
  const check = verifyPayment(tx, { transactionHash: hash, amountCents: boost.amount_cents });
  if (!check.ok) {
    if (check.reason !== "not_paid") console.error("Pagamento recusado para o pedido", boost.id, check.reason);
    return "pending";
  }

  const { data: result, error: confirmError } = await supabaseAdmin.rpc("confirm_boost_payment", {
    _transaction_hash: hash,
    _paid_cents: check.paidCents,
    ...(check.reference ? { _reference: check.reference } : {}),
  });
  if (confirmError) throw new Error("Não foi possível registrar o pagamento");
  return result === "paid" || result === "refund_requested" || result === "refunded" ? result : "pending";
}

/** Marks unpaid orders older than a day as expired; a late payment is still recognised. */
export async function expireStaleOrders(): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.rpc("expire_stale_boost_orders");
  if (error) console.error("Não foi possível vencer pedidos antigos");
}
