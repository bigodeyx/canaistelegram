import { test } from "node:test";
import assert from "node:assert/strict";
import { createPixTransaction, extractPix, getTransaction, verifyPayment } from "./boost.server";

test("WiinPay PAID is normalized to the stored paid status", () => {
  assert.equal(extractPix({ data: { hash: "payment-123", status: "PAID" } }).status, "paid");
});

test("legacy paid responses remain supported", () => {
  assert.equal(extractPix({ status: "paid" }).status, "paid");
});

test("pending payments are not treated as paid", () => {
  assert.equal(extractPix({ status: "PENDING" }).status, "pending");
});

test("payment/list nests the paid payment under data.payment", () => {
  const raw = {
    data: {
      message: "Seu pagamento foi encontrado com sucesso.",
      payment: {
        paymentId: "e5687f4692be4f1b920bfe689a6a00c3",
        pixCode: "00020101021226810014br.gov.bcb.pix2559qr.woovi.com/qr/v2/cob/7f4f9516",
        status: "PAID",
      },
    },
  };
  const parsed = extractPix(raw);
  assert.equal(parsed.transactionHash, "e5687f4692be4f1b920bfe689a6a00c3");
  assert.equal(parsed.pixCode, "00020101021226810014br.gov.bcb.pix2559qr.woovi.com/qr/v2/cob/7f4f9516");
  assert.equal(parsed.status, "paid");
});

test("payment/list nests a pending payment without marking it paid", () => {
  const raw = {
    data: {
      message: "Seu pagamento foi encontrado com sucesso.",
      payment: {
        paymentId: "e5687f4692be4f1b920bfe689a6a00c3",
        pixCode: "00020101021226810014br.gov.bcb.pix2559qr.woovi.com/qr/v2/cob/7f4f9516",
        status: "PENDING",
      },
    },
  };
  const parsed = extractPix(raw);
  assert.equal(parsed.transactionHash, "e5687f4692be4f1b920bfe689a6a00c3");
  assert.equal(parsed.status, "pending");
});

test("payment verification uses WiinPay v2 payment/list and Bearer authentication", async () => {
  const originalFetch = globalThis.fetch;
  const originalToken = process.env["WOLFPAY_API_TOKEN"];
  process.env["WOLFPAY_API_TOKEN"] = "test-only-token";
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    assert.equal(url.origin, "https://api-v2.wiinpay.com.br");
    assert.equal(url.pathname, "/payment/list/payment-123");
    assert.equal(url.search, "");
    assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer test-only-token");
    return Response.json({ data: { hash: "payment-123", status: "PAID" } });
  };
  try {
    assert.equal((await getTransaction("payment-123"))?.status, "paid");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalToken === undefined) delete process.env["WOLFPAY_API_TOKEN"];
    else process.env["WOLFPAY_API_TOKEN"] = originalToken;
  }
});

test("create uses payment/create with api_key and R$9.90, not legacy cent values", async () => {
  const originalFetch = globalThis.fetch;
  const originalToken = process.env["WOLFPAY_API_TOKEN"];
  process.env["WOLFPAY_API_TOKEN"] = "test-only-token";
  globalThis.fetch = async (input, init) => {
    assert.equal(String(input), "https://api-v2.wiinpay.com.br/payment/create");
    assert.equal(init?.method, "POST");
    assert.deepEqual(JSON.parse(String(init?.body)), {
      api_key: "test-only-token", value: 9.9, name: "Test Customer",
      email: "test@example.com", description: "Impulsionamento",
      webhook_url: "https://telegruposbrasil.com/api/public/webhooks/wolfpay",
    });
    return Response.json({ paymentId: "payment-123", pixCode: "test-pix-code", status: "PENDING" }, { status: 201 });
  };
  try {
    const result = await createPixTransaction({ amountCents: 990, title: "Impulsionamento",
      postbackUrl: "https://telegruposbrasil.com/api/public/webhooks/wolfpay",
      customer: { name: "Test Customer", email: "test@example.com", document: "12345678901", phone: "11999999999" },
    });
    assert.equal(result.transactionHash, "payment-123");
    assert.equal(result.pixCode, "test-pix-code");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalToken === undefined) delete process.env["WOLFPAY_API_TOKEN"];
    else process.env["WOLFPAY_API_TOKEN"] = originalToken;
  }
});

const paidPix = (over: Record<string, unknown> = {}) =>
  extractPix({ data: { payment: { paymentId: "pay-1", status: "PAID", paymentType: "PIX", value: 9.4, total: 9.9, endToEndId: "E123", ...over } } });
const order = { transactionHash: "pay-1", amountCents: 990 };

test("a paid Pix of the order's exact amount settles the order", () => {
  assert.deepEqual(verifyPayment(paidPix(), order), { ok: true, paidCents: 990, reference: "E123" });
});

test("the amount charged is the gross total, not the net value after fees", () => {
  assert.equal(paidPix().amountCents, 990);
});

test("an unpaid payment does not settle the order", () => {
  assert.deepEqual(verifyPayment(paidPix({ status: "PENDING" }), order), { ok: false, reason: "not_paid" });
});

test("a payment of a different amount does not settle the order", () => {
  assert.deepEqual(verifyPayment(paidPix({ total: 1 }), order), { ok: false, reason: "amount_mismatch" });
  assert.deepEqual(verifyPayment(paidPix({ total: undefined, value: undefined }), order), { ok: false, reason: "amount_mismatch" });
});

test("a payment with another identifier does not settle the order", () => {
  assert.deepEqual(verifyPayment(paidPix({ paymentId: "pay-2" }), order), { ok: false, reason: "wrong_transaction" });
});

test("a payment that is not Pix does not settle the order", () => {
  assert.deepEqual(verifyPayment(paidPix({ paymentType: "CARD" }), order), { ok: false, reason: "wrong_method" });
});
