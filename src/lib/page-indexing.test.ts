import { test } from "node:test";
import assert from "node:assert/strict";
import { fallbackHead, parsePageParam } from "./page-indexing";
import { buildSitemapEntries } from "./sitemap";

const robots = (head: { meta: Array<Record<string, string>> } | null) =>
  head?.meta.find((m) => m["name"] === "robots")?.["content"];

test("Página inexistente não é indexável e não tem canonical", () => {
  const head = fallbackHead("notFound", false, "Canal não encontrado");
  assert.equal(robots(head), "noindex,follow");
  assert.equal(head?.meta[0]?.["title"], "Canal não encontrado");
  assert.equal("links" in (head ?? {}), false);
});

test("Falha temporária nunca vira página inexistente nem noindex", () => {
  const head = fallbackHead("error", false, "Canal não encontrado");
  assert.equal(robots(head), undefined);
  assert.notEqual(head?.meta[0]?.["title"], "Canal não encontrado");
});

test("Página válida carregada usa o próprio head", () => {
  assert.equal(fallbackHead("success", true, "Canal não encontrado"), null);
});

test("Índice paginado só aceita a forma canônica de páginas a partir da 2", () => {
  assert.equal(parsePageParam("2"), 2);
  assert.equal(parsePageParam("17"), 17);
  for (const raw of ["1", "0", "-2", "02", "2.0", "1e1", "abc", "", " 2"]) {
    assert.equal(parsePageParam(raw), null, raw);
  }
});

const input = {
  base: "https://telegruposbrasil.com",
  channels: [
    { slug: "a", content_updated_at: "2026-01-01T00:00:00Z" },
    { slug: "b", content_updated_at: null },
    { slug: "a", content_updated_at: "2026-01-02T00:00:00Z" },
  ],
  categorySlugs: ["noticias"],
  landingSlugs: ["telegram-18"],
  articles: [{ slug: "guia", updatedAt: "2026-02-01" }],
  indexPageSize: 1,
};

test("Sitemap lista cada endereço uma única vez", () => {
  const locs = buildSitemapEntries(input).map((e) => e.loc);
  assert.equal(new Set(locs).size, locs.length);
  assert.equal(locs.filter((l) => l.endsWith("/canal/a")).length, 1);
});

test("Sitemap só contém grupos recebidos como aprovados e páginas do índice que existem", () => {
  const locs = buildSitemapEntries(input).map((e) => e.loc);
  const canal = locs.filter((l) => l.includes("/canal/"));
  assert.deepEqual(canal.sort(), ["https://telegruposbrasil.com/canal/a", "https://telegruposbrasil.com/canal/b"]);
  const pages = locs.filter((l) => l.includes("/todos-os-canais"));
  assert.deepEqual(pages, [
    "https://telegruposbrasil.com/todos-os-canais",
    "https://telegruposbrasil.com/todos-os-canais/pagina/2",
  ]);
});

test("Sitemap sem data de alteração omite lastmod em vez de inventar uma", () => {
  const b = buildSitemapEntries(input).find((e) => e.loc.endsWith("/canal/b"));
  assert.equal(b && "lastmod" in b, false);
});

test("Sitemap uses the significant-content date, never an activity timestamp", () => {
  const entries = buildSitemapEntries({
    ...input,
    channels: [{ slug: "stable", content_updated_at: "2026-01-01T00:00:00Z", updated_at: "2026-12-20T00:00:00Z" } as typeof input.channels[number]],
  });
  assert.equal(entries.find(e => e.loc.endsWith("/canal/stable"))?.lastmod, "2026-01-01T00:00:00.000Z");
});
test("Invalid historical content dates are omitted without dropping the URL", () => {
  const e = buildSitemapEntries({ ...input, channels: [{ slug: "unknown", content_updated_at: "invalid" }] })
    .find(e => e.loc.endsWith("/canal/unknown"));
  assert.ok(e);
  assert.equal("lastmod" in e, false);
});
