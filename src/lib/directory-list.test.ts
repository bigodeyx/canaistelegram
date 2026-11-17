import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PUBLIC_RANKING_LIMIT,
  isPublicRankingRow,
  publicRankingRows,
} from "./directory-list";

test("Mais votados aceita canais aprovados que não são +18", () => {
  assert.equal(
    isPublicRankingRow({ status: "approved", type: "channel", is_adult: false }),
    true,
  );
});

test("Mais votados aceita grupos aprovados que não são +18", () => {
  assert.equal(
    isPublicRankingRow({ status: "approved", type: "group", is_adult: false }),
    true,
  );
});

test("A lista pública nunca mostra comunidade +18", () => {
  assert.equal(
    isPublicRankingRow({ status: "approved", type: "group", is_adult: true }),
    false,
  );
});

test("A lista pública nunca mostra comunidade sem aprovação", () => {
  assert.equal(
    isPublicRankingRow({ status: "pending", type: "channel", is_adult: false }),
    false,
  );
});

test("A lista pública exige o aviso de +18 marcado como não", () => {
  assert.equal(
    isPublicRankingRow({ status: "approved", type: "channel", is_adult: null }),
    false,
  );
});

test("Grupos e canais ficam juntos na lista, o resto fica de fora", () => {
  const rows = [
    { title: "Promo Relâmpago", status: "approved", type: "channel", is_adult: false },
    { title: "Empreender BR", status: "approved", type: "group", is_adult: false },
    { title: "Casais Livres", status: "approved", type: "group", is_adult: true },
    { title: "Em análise", status: "pending", type: "channel", is_adult: false },
  ];
  assert.deepEqual(publicRankingRows(rows).map((r) => r.title), [
    "Promo Relâmpago",
    "Empreender BR",
  ]);
});

test("O limite da lista é alto o bastante para não cortar o topo", () => {
  assert.ok(PUBLIC_RANKING_LIMIT >= 200);
});
