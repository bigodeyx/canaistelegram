import { test } from "node:test";
import assert from "node:assert/strict";
import { thankYouSchema, THANK_YOU_DEFAULTS } from "./thank-you";

test("accepts an https product link", () => {
  assert.equal(thankYouSchema.safeParse({ ...THANK_YOU_DEFAULTS, button_url: "https://t.me/meubot" }).success, true);
});

test("rejects javascript and http links", () => {
  assert.equal(thankYouSchema.safeParse({ ...THANK_YOU_DEFAULTS, button_url: "javascript:alert(1)" }).success, false);
  assert.equal(thankYouSchema.safeParse({ ...THANK_YOU_DEFAULTS, button_url: "http://exemplo.com" }).success, false);
});
