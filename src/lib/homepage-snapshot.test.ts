import { test } from "node:test";
import assert from "node:assert/strict";
import { loadHomepageSnapshot } from "./homepage-snapshot";

const empty = { categories: [], featured: [], popular: [], recent: [], counts: { channels: 0, groups: 0, views: 0 } };
test("homepage snapshot validates response and permits empty public catalog", async () => {
  assert.deepEqual(await loadHomepageSnapshot(async () => ({ data: empty, error: null })), empty);
});
test("fallback only for absent additive RPC", async () => {
  assert.equal(await loadHomepageSnapshot(async () => ({ data: null, error: { code: "PGRST202" } })), null);
  await assert.rejects(loadHomepageSnapshot(async () => ({ data: null, error: { code: "XX000" } })));
});
test("rejects private extra fields and negative counts", async () => {
  await assert.rejects(loadHomepageSnapshot(async () => ({ data: { ...empty, user_id: "private" }, error: null })));
  await assert.rejects(loadHomepageSnapshot(async () => ({ data: { ...empty, counts: { ...empty.counts, views: -1 } }, error: null })));
});
