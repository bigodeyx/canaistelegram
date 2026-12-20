import { test } from "node:test";
import assert from "node:assert/strict";
import { readSitemapChannels } from "./sitemap-channels";

const date = "2026-12-20T00:00:00Z";
const row = (id: number) => ({ id: String(id).padStart(5, "0"), slug: `grupo-${id}`, content_updated_at: date });
const missing = { code: "42703", message: "column channels.content_updated_at does not exist" };

test("keyset reads all 1201 URLs in ID order with accurate dates", async () => {
  const rows = Array.from({ length: 1201 }, (_, i) => row(i + 1));
  const requests: (string | null)[] = [];
  const out = await readSitemapChannels(async (cursor, includeLastmod, limit) => {
    requests.push(cursor);
    assert.equal(includeLastmod, true);
    return { data: rows.filter(r => cursor === null || r.id > cursor).slice(0, limit), error: null };
  });
  assert.deepEqual(requests, [null, "01000"]);
  assert.equal(out.length, 1201);
  assert.deepEqual(out[1200], { slug: "grupo-1201", content_updated_at: date });
  assert.equal("id" in out[0], false);
});
test("schema rollout fallback preserves every URL and omits dates", async () => {
  const calls: boolean[] = [];
  const out = await readSitemapChannels(async (_cursor, withDate) => {
    calls.push(withDate);
    return withDate ? { data: null, error: missing } : { data: [row(1)], error: null };
  });
  assert.deepEqual(calls, [true, false]);
  assert.deepEqual(out, [{ slug: "grupo-1", content_updated_at: null }]);
});
test("real database errors never produce a partial sitemap", async () => {
  const error = { code: "42501", message: "permission denied" };
  await assert.rejects(readSitemapChannels(async (cursor) =>
    cursor === null ? { data: [row(1)], error: null } : { data: null, error }, 1),
    e => e === error);
  await assert.rejects(readSitemapChannels(async () => ({ data: null, error: { code: "42703", message: "another column" } })));
});
test("pagination must advance and null responses are errors", async () => {
  await assert.rejects(readSitemapChannels(async () => ({ data: [row(1)], error: null }), 1), /did not advance/);
  await assert.rejects(readSitemapChannels(async () => ({ data: null, error: null })), /no data/);
});
test("empty catalog and exact page boundary terminate", async () => {
  assert.deepEqual(await readSitemapChannels(async () => ({ data: [], error: null })), []);
  const result = await readSitemapChannels(async (cursor) => ({ data: cursor ? [] : [row(2)], error: null }), 1);
  assert.deepEqual(result, [{ slug: "grupo-2", content_updated_at: date }]);
});
