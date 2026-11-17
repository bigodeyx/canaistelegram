import { test } from "node:test";
import assert from "node:assert/strict";
import { orderFor, sortChannels } from "./channel-sort";

const row = (title: string, votes_up: number, views: number, created_at: string) => ({
  title,
  votes_up,
  views,
  created_at,
});

const A = row("Alpha", 5, 10, "2026-01-01T00:00:00.000Z");
const B = row("Beta", 5, 90, "2026-06-01T00:00:00.000Z");
const C = row("Gamma", 2, 500, "2026-03-01T00:00:00.000Z");
const D = row("Delta", 5, 90, "2026-06-01T00:00:00.000Z");

const titles = (rows: Array<{ title: string }>) => rows.map((r) => r.title);

test("Mais votados usa votos primeiro e visitas como desempate", () => {
  assert.deepStrictEqual(titles(sortChannels([C, B, A], "top")), ["Beta", "Alpha", "Gamma"]);
});

test("Mais recentes usa a data de cadastro, da mais nova para a mais antiga", () => {
  assert.deepStrictEqual(titles(sortChannels([A, B, C], "new")), ["Beta", "Gamma", "Alpha"]);
});

test("Mais acessados usa as visitas, da maior para a menor", () => {
  assert.deepStrictEqual(titles(sortChannels([A, B, C], "popular")), ["Gamma", "Beta", "Alpha"]);
});

test("A mesma lista embaralhada chega na mesma ordem", () => {
  assert.deepStrictEqual(titles(sortChannels([A, B, C, D], "top")), titles(sortChannels([D, C, B, A], "top")));
});

test("Todo filtro termina com um desempate por título", () => {
  for (const sort of ["top", "new", "popular"] as const) {
    const spec = orderFor(sort);
    assert.deepStrictEqual(spec[spec.length - 1], { column: "title", ascending: true });
  }
});
