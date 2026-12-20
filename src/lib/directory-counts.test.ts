import { test } from "node:test";
import assert from "node:assert/strict";
import { loadDirectoryCounts, sumDirectoryViews } from "./directory-counts";

const counts = { channels: 23, groups: 45, views: 12000 };
test("One aggregate response preserves the old counter shape", async () => {
  let legacyCalls = 0;
  assert.deepEqual(await loadDirectoryCounts(
    async () => ({ data: [counts], error: null }),
    async () => { legacyCalls++; return counts; },
  ), counts);
  assert.equal(legacyCalls, 0);
});
test("An empty approved catalog returns zeros", async () => {
  const zero = { channels: 0, groups: 0, views: 0 };
  assert.deepEqual(await loadDirectoryCounts(async () => ({ data: [zero], error: null }), async () => counts), zero);
});
test("Only a missing RPC falls back during rollout", async () => {
  let calls = 0;
  assert.deepEqual(await loadDirectoryCounts(
    async () => ({ data: null, error: { code: "PGRST202" } }),
    async () => { calls++; return counts; },
  ), counts);
  assert.equal(calls, 1);
  const error = { code: "42501" };
  await assert.rejects(loadDirectoryCounts(async () => ({ data: null, error }), async () => { calls++; return counts; }), (e) => e === error);
  assert.equal(calls, 1);
});
test("Malformed or incomplete aggregate is an error, not misleading zeros", async () => {
  for (const data of [[], null, [counts, counts], [{ ...counts, views: NaN }], [{ ...counts, groups: -1 }]]) {
    await assert.rejects(loadDirectoryCounts(async () => ({ data, error: null }), async () => counts), /Invalid/);
  }
});
test("Compatibility sum includes all 1201 rows beyond the API row cap", async () => {
  const rows = Array.from({ length: 1201 }, (_, i) => ({ views: i === 0 ? null : 2 }));
  const calls: number[][] = [];
  assert.equal(await sumDirectoryViews(async (from, to) => {
    calls.push([from, to]);
    return rows.slice(from, to + 1);
  }), 2400);
  assert.deepEqual(calls, [[0, 499], [500, 999], [1000, 1499]]);
});
test("Compatibility sum handles exact page boundaries and propagates errors", async () => {
  let calls = 0;
  assert.equal(await sumDirectoryViews(async () => (++calls === 1 ? Array.from({ length: 500 }, () => ({ views: 1 })) : [])), 500);
  assert.equal(calls, 2);
  await assert.rejects(sumDirectoryViews(async () => { throw new Error("database unavailable"); }), /database unavailable/);
});
