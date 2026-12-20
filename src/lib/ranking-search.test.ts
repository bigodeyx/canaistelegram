import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRankingSearchIndex, filterRankingSearchIndex } from "./ranking-search";

const rows = [
  { id: 1, title: "Notícias", description: "Economia e informação", category: { slug: "noticias" } },
  { id: 2, title: "Educação", description: "Notícias de cursos", category: { slug: "educacao" } },
  { id: 3, title: "Jogos", description: null, category: null },
  { id: 4, title: "Futebol", description: "Notícias", category: { slug: "noticias" } },
];
const index = buildRankingSearchIndex(rows);

test("ranking search retains every card and original order when unfiltered", () => {
  assert.deepEqual(filterRankingSearchIndex(index, "", ""), rows);
  assert.equal(filterRankingSearchIndex(index, "  ", "")[0], rows[0]);
});
test("ranking search uses title and description, case and accent insensitively", () => {
  assert.deepEqual(filterRankingSearchIndex(index, " NOTICIAS ", "").map((r) => r.id), [1, 2, 4]);
  assert.deepEqual(filterRankingSearchIndex(index, "informacao", "").map((r) => r.id), [1]);
});
test("ranking category filter and search intersect without changing order", () => {
  assert.deepEqual(filterRankingSearchIndex(index, "notícias", "noticias").map((r) => r.id), [1, 4]);
  assert.deepEqual(filterRankingSearchIndex(index, "", "educacao").map((r) => r.id), [2]);
  assert.deepEqual(filterRankingSearchIndex(index, "jogos", "noticias"), []);
});
test("all 200 rows remain searchable without pagination", () => {
  const many = Array.from({ length: 200 }, (_, i) => ({ title: `Grupo ${i}`, description: "", category: null }));
  const indexed = buildRankingSearchIndex(many);
  assert.equal(filterRankingSearchIndex(indexed, "", "").length, 200);
  assert.equal(filterRankingSearchIndex(indexed, "Grupo 199", "").length, 1);
});
