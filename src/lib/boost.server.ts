// WiinPay v2 uses the existing transaction contract; retain legacy secret names.
const API_BASE = "https://api-v2.wiinpay.com.br/api/public/v1";

export const BOOST_PRICE_CENTS = 2990;
export const BOOST_DAYS = 30;

function token() {
  const t = process.env["WOLFPAY_API_TOKEN"];
  if (!t) throw new Error("WOLFPAY_API_TOKEN não configurado");
  return t;
}

function onlyDigits(v: string) {
  return (v || "").replace(/\D/g, "");
}

export type PixResult = {
  transactionHash: string;
  pixCode: string | null;
  pixQrCode: string | null;
  status: string;
  raw: unknown;
};

function pick(obj: any, paths: string[]): string | null {
  for (const p of paths) {
    const value = p.split(".").reduce<any>((acc, k) => (acc == null ? acc : acc[k]), obj);
    if (typeof value === "string" && value.length > 0) return value;
  }
  return null;
}

export function extractPix(raw: any): PixResult {
  const data = raw?.data ?? raw;
  const rawStatus =
    (pick(data, ["payment_status", "status", "transaction_status"]) ?? "pending").toLowerCase();
  const status = ["paid", "approved", "completed"].includes(rawStatus) ? "paid" : rawStatus;
  const qrBase64 = pick(data, ["pix.qr_code_base64", "qr_code_base64"]);
  return {
    transactionHash:
      pick(data, ["hash", "transaction_hash", "id", "transaction.hash"]) ?? "",
    pixCode: pick(data, [
      "pix.pix_qr_code",
      "pix.qr_code",
      "pix.emv",
      "pix_qr_code",
      "qr_code",
      "pix.copy_paste",
      "pix_code",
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
    raw: data,
  };
}


export async function createPixTransaction(input: {
  amountCents: number;
  title: string;
  postbackUrl: string;
  customer: { name: string; email: string; document: string; phone: string };
}): Promise<PixResult> {
  const body: Record<string, unknown> = {
    amount: input.amountCents,
    payment_method: "pix",
    customer: {
      name: input.customer.name,
      email: input.customer.email,
      phone_number: onlyDigits(input.customer.phone),
      document: onlyDigits(input.customer.document),
    },
    cart: [
      {
        title: input.title,
        cover: null,
        price: input.amountCents,
        quantity: 1,
        operation_type: 1,
        tangible: false,
        ...(process.env["WOLFPAY_PRODUCT_HASH"]
          ? { product_hash: process.env["WOLFPAY_PRODUCT_HASH"] }
          : {}),
      },
    ],
    expire_in_days: 1,
    transaction_origin: "api",
    postback_url: input.postbackUrl,
  };
  if (process.env["WOLFPAY_OFFER_HASH"]) body["offer_hash"] = process.env["WOLFPAY_OFFER_HASH"];

  const res = await fetch(`${API_BASE}/transactions?api_token=${encodeURIComponent(token())}`, {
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
      json?.message || "Não foi possível gerar o Pix agora. Tente novamente em instantes.",
    );
  }

  const parsed = extractPix(json);
  if (!parsed.transactionHash) {
    console.error("WiinPay response sem hash");
    throw new Error("Resposta inesperada do gateway de pagamento.");
  }
  return parsed;
}

export async function getTransaction(hash: string): Promise<PixResult | null> {
  const res = await fetch(
    `${API_BASE}/transactions/${encodeURIComponent(hash)}?api_token=${encodeURIComponent(token())}`,
    { headers: { Accept: "application/json" } },
  );
  if (!res.ok) {
    console.error("WiinPay get transaction failed", res.status);
    return null;
  }
  return extractPix(await res.json());
}

export async function activateBoostByHash(hash: string): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: boost } = await supabaseAdmin
    .from("boosts")
    .select("id, channel_id, days, status")
    .eq("transaction_hash", hash)
    .maybeSingle();
  if (!boost) return false;
  if (boost.status === "paid") return true;

  const tx = await getTransaction(hash);
  if (!tx || tx.status !== "paid") return false;

  const until = new Date(Date.now() + (boost.days || BOOST_DAYS) * 24 * 60 * 60 * 1000);
  await supabaseAdmin
    .from("boosts")
    .update({ status: "paid", paid_at: new Date().toISOString(), expires_at: until.toISOString() })
    .eq("id", boost.id);
  await supabaseAdmin
    .from("channels")
    .update({ is_featured: true, featured_until: until.toISOString(), status: "approved" })
    .eq("id", boost.channel_id);
  return true;
}
