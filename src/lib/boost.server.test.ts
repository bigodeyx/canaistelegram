import { test } from "node:test";
import assert from "node:assert/strict";
import { extractPix, getTransaction } from "./boost.server";

test("WiinPay PAID is normalized to the stored paid status", () => {
  assert.equal(extractPix({ data: { hash: "payment-123", status: "PAID" } }).status, "paid");
});

test("legacy paid responses remain supported", () => {
  assert.equal(extractPix({ status: "paid" }).status, "paid");
});

test("pending payments are not treated as paid", () => {
  assert.equal(extractPix({ status: "PENDING" }).status, "pending");
});

test("transaction verification uses the WiinPay v2 host and existing API path", async () => {
  const originalFetch = globalThis.fetch;
  const originalToken = process.env["WOLFPAY_API_TOKEN"];
  process.env["WOLFPAY_API_TOKEN"] = "test-only-token";
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    assert.equal(url.origin, "https://api-v2.wiinpay.com.br");
    assert.equal(url.pathname, "/api/public/v1/transactions/payment-123");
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