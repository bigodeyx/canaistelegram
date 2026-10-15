import { describe, expect, test } from "bun:test";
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
    expect(selectLandingEntries(entries, topic("grupos-de-ofertas-e-promocoes-telegram"))).toEqual([entries[0]]);
  });
  test("keeps adult entries out of the stickers page", () => {
    const entries = [row("Figurinhas", true), row("Stickers Brasil")];
    expect(selectLandingEntries(entries, topic("grupos-de-telegram-de-figurinhas"))).toEqual([entries[1]]);
  });
  test("keeps the movies page restricted to channels", () => {
    const entries = [row("Cinema", false, "group"), row("Cinema", false, "channel")];
    expect(selectLandingEntries(entries, topic("canais-de-filmes-e-series-telegram"))).toEqual([entries[1]]);
  });
  test("ignores accents when matching promotions", () => {
    expect(selectLandingEntries([row("Promoções")], topic("grupos-de-ofertas-e-promocoes-telegram"))).toHaveLength(1);
  });
  test("does not match vaga inside vagalume", () => {
    expect(selectLandingEntries([row("Vagalume")], topic("grupos-de-empregos-telegram"))).toEqual([]);
  });
  test("preserves the adult audience filter when there are no eligible entries", () => {
    expect(selectLandingEntries([row("Comunidade")], topic("telegram-18"))).toEqual([]);
  });
});