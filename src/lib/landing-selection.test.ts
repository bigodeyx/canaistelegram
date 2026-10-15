import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { LANDINGS_BY_SLUG } from "./landings";
import { selectLandingEntries } from "./landing-selection";

const row = (title: string, adult = false, type = "channel") => ({ title, is_adult: adult, type });
function topic(slug: string) {
  const landing = LANDINGS_BY_SLUG.get(slug);
  if (!landing) throw new Error(`Missing topic: ${slug}`);
  return landing;
}

describe("thematic directory selection", () => {
  test("does not fill a promotions page with unrelated channels", () => {
    const entries = [row("Ofertas e cupons"), row("Notícias de futebol")];
    assert.deepEqual(selectLandingEntries(entries, topic("grupos-de-ofertas-e-promocoes-telegram")), [entries[0]]);
  });
  test("keeps adult entries out of the stickers page", () => {
    const entries = [row("Figurinhas", true), row("Stickers Brasil")];
    assert.deepEqual(selectLandingEntries(entries, topic("grupos-de-telegram-de-figurinhas")), [entries[1]]);
  });
  test("keeps the movies page restricted to channels", () => {
    const entries = [row("Cinema", false, "group"), row("Cinema", false, "channel")];
    assert.deepEqual(selectLandingEntries(entries, topic("canais-de-filmes-e-series-telegram")), [entries[1]]);
  });
  test("ignores accents when matching promotions", () => {
    assert.equal(selectLandingEntries([row("Promoções")], topic("grupos-de-ofertas-e-promocoes-telegram")).length, 1);
  });
  test("does not match vaga inside vagalume", () => {
    assert.deepEqual(selectLandingEntries([row("Vagalume")], topic("grupos-de-empregos-telegram")), []);
  });
  test("preserves the adult audience filter when there are no eligible entries", () => {
    assert.deepEqual(selectLandingEntries([row("Comunidade")], topic("telegram-18")), []);
  });
});