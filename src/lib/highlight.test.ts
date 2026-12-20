import { test } from "node:test";
import assert from "node:assert/strict";
import { boostOrderLabel, canRequestRefund, highlightFilter, isHighlighted } from "./highlight";

const now = new Date("2026-12-20T12:00:00Z");
const future = "2027-01-10T00:00:00Z";
const past = "2026-12-01T00:00:00Z";

test("pending or rejected groups are never highlighted, even with paid days or editorial flag", () => {
  assert.equal(isHighlighted({ status: "pending", featured_until: future, is_editorial: true }, now), false);
  assert.equal(isHighlighted({ status: "rejected", featured_until: future, is_editorial: false }, now), false);
});

test("a paid highlight runs until its date and stops after it", () => {
  assert.equal(isHighlighted({ status: "approved", is_editorial: false, featured_until: future }, now), true);
  assert.equal(isHighlighted({ status: "approved", is_editorial: false, featured_until: past, is_featured: true }, now), false);
});

test("an editorial highlight is permanent and independent of paid dates", () => {
  assert.equal(isHighlighted({ status: "approved", is_editorial: true, featured_until: null }, now), true);
  assert.equal(isHighlighted({ status: "approved", is_editorial: true, featured_until: past }, now), true);
});

test("the public filter asks for editorial or a paid date still in the future", () => {
  assert.equal(highlightFilter(now), "is_editorial.eq.true,featured_until.gt.2026-12-20T12:00:00.000Z");
});

test("a paid order waits for approval until its days are credited", () => {
  const base = { created_at: past };
  assert.equal(boostOrderLabel({ ...base, status: "pending" }, now), "awaiting_payment");
  assert.equal(boostOrderLabel({ ...base, status: "paid", activated_at: null }, now), "paid_awaiting_approval");
  assert.equal(boostOrderLabel({ ...base, status: "paid", activated_at: past, expires_at: future }, now), "running");
  assert.equal(boostOrderLabel({ ...base, status: "paid", activated_at: past, expires_at: past }, now), "ended");
  assert.equal(boostOrderLabel({ ...base, status: "refund_requested" }, now), "refund_requested");
  assert.equal(boostOrderLabel({ ...base, status: "refunded" }, now), "refunded");
});

test("the owner can ask for a refund only while the paid days were not used", () => {
  const order = { status: "paid", created_at: past, activated_at: null };
  assert.equal(canRequestRefund(order, "rejected"), true);
  assert.equal(canRequestRefund(order, "pending"), true);
  assert.equal(canRequestRefund({ ...order, activated_at: past }, "approved"), false);
  assert.equal(canRequestRefund({ ...order, status: "pending" }, "pending"), false);
});
