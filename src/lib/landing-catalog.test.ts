import { test } from "node:test";
import assert from "node:assert/strict";
import { LANDINGS_BY_SLUG } from "./landings";
import { loadLandingCatalog } from "./landing-catalog";
import { selectLandingEntries } from "./landing-selection";

const topic = (slug: string) => LANDINGS_BY_SLUG.get(slug)!;
const row = (n: number, title = "Comunidade") => ({ id: n, title, type: "group", is_adult: false });
const fixture = (rows: ReturnType<typeof row>[], cap = 1000) => {
  const calls: [number, number, boolean][] = [];
  return {
    calls,
    read: async (from: number, to: number, count: boolean) => {
      calls.push([from, to, count]);
      return { rows: rows.slice(from, Math.min(to + 1, from + cap)), count: count ? rows.length : null };
    },
  };
};

test("Generic topic reads only 60 ordered cards and the full exact count", async () => {
  const rows = Array.from({ length: 734 }, (_, i) => row(i + 1));
  const { read, calls } = fixture(rows);
  const landing = topic("links-de-grupos-do-telegram");
  const result = await loadLandingCatalog(landing, read);
  assert.deepEqual(calls, [[0, 59, true]]);
  assert.equal(result.matchedCount, 734);
  assert.deepEqual(result.items, selectLandingEntries(rows, landing).slice(0, 60));
});

test("Specific topic reads the complete catalogue and retains late high-relevance matches", async () => {
  const rows = Array.from({ length: 1050 }, (_, i) =>
    row(i + 1, i === 1049 ? "Vagas emprego trabalho" : i === 3 ? "Vagas" : "Comunidade"));
  const { read, calls } = fixture(rows);
  const landing = topic("grupos-de-empregos-telegram");
  const result = await loadLandingCatalog(landing, read);
  assert.deepEqual(calls, [[0, 999, true], [1000, 1049, false]]);
  assert.deepEqual(result.items, selectLandingEntries(rows, landing).slice(0, 60));
  assert.equal(result.matchedCount, 2);
  assert.equal(result.items[0].id, 1050);
});

test("Exact count avoids a redundant read and respects a smaller server cap", async () => {
  const rows = Array.from({ length: 1000 }, (_, i) => row(i + 1, "Vagas"));
  const landing = topic("grupos-de-empregos-telegram");
  const normal = fixture(rows);
  assert.equal((await loadLandingCatalog(landing, normal.read)).matchedCount, 1000);
  assert.deepEqual(normal.calls, [[0, 999, true]]);
  const capped = fixture(rows, 400);
  const result = await loadLandingCatalog(landing, capped.read);
  assert.equal(result.matchedCount, 1000);
  assert.deepEqual(capped.calls, [[0, 999, true], [400, 999, false], [800, 999, false]]);
  assert.deepEqual(result.items, rows.slice(0, 60));
});

test("Empty topic stays empty, missing count and interrupted reads fail instead of indexing partial output", async () => {
  const landing = topic("grupos-de-empregos-telegram");
  const empty = fixture([]);
  assert.deepEqual(await loadLandingCatalog(landing, empty.read), { items: [], matchedCount: 0 });
  await assert.rejects(loadLandingCatalog(landing, async () => ({ rows: [], count: null })), /Missing exact/);
  await assert.rejects(loadLandingCatalog(landing, async (from) =>
    from === 0 ? { rows: [row(1)], count: 2 } : { rows: [], count: null }), /Incomplete/);
  await assert.rejects(loadLandingCatalog(landing, async (from) => {
    if (from === 0) return { rows: [row(1)], count: 2 };
    throw new Error("db unavailable");
  }), /db unavailable/);
});
