import { test } from "node:test";
import assert from "node:assert/strict";
import { trackTelegramJoinConversion, TELEGRAM_CONVERSION_SEND_TO } from "./analytics";

test("clicking 'Entrar no grupo' sends the Google Ads conversion with the right id", () => {
  const calls: Array<{ command: string; target: string; params: Record<string, unknown> }> = [];
  (globalThis as Record<string, unknown>).window = {
    gtag: (command: string, target: string, params: Record<string, unknown>) =>
      calls.push({ command, target, params }),
  };
  try {
    trackTelegramJoinConversion({ slug: "meu-grupo", type: "group", category: "Estudos" });

    assert.equal(calls.length, 1);
    assert.equal(calls[0].command, "event");
    assert.equal(calls[0].target, "conversion");
    assert.equal(calls[0].params.send_to, TELEGRAM_CONVERSION_SEND_TO);
    assert.equal(calls[0].params.send_to, "AW-18297226684/DXY0CJ2Uod4cELyL5pRE");
    assert.equal(calls[0].params.channel_slug, "meu-grupo");
    assert.equal(calls[0].params.channel_category, "Estudos");
  } finally {
    delete (globalThis as Record<string, unknown>).window;
  }
});

test("does nothing when the ads tag is not loaded", () => {
  (globalThis as Record<string, unknown>).window = {};
  try {
    assert.doesNotThrow(() => trackTelegramJoinConversion({ slug: "x" }));
  } finally {
    delete (globalThis as Record<string, unknown>).window;
  }
});
