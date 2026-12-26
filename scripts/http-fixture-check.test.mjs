import { test } from "node:test";
import assert from "node:assert/strict";

const BASE = "http://127.0.0.1:8080";
const API = "http://127.0.0.1:54321";
const SITE = "https://telegruposbrasil.com";
const get = async (path) => {
  const response = await fetch(BASE + path, { redirect: "manual", signal: AbortSignal.timeout(30000) });
  return { response, html: await response.text() };
};
const slug = (n) => "fixture-grupo-" + String(n).padStart(4, "0");
const path = (n) => "/canal/" + slug(n);
const noPrivate = (html) => assert.doesNotMatch(html, /private-(?:fixture|owner-fixture|moderation-fixture)-/);
const changeMode = async (mode) => {
  const res = await fetch(API + "/fixture-mode?mode=" + mode, { method: "POST" });
  assert.equal(res.status, 200);
};
test("SSR detail has meaningful H1, description and related links", async () => {
  const { response, html } = await get(path(1));
  assert.equal(response.status, 200);
  assert.match(html, /<h1\b[^>]*>[\s\S]*?Comunidade de teste 0001[\s\S]*?<\/h1>/);
  assert.match(html, /Descrição pública fictícia 1/);
  assert.ok(html.includes('href="' + path(2) + '"'));
  assert.ok(html.includes(SITE + path(1)));
  noPrivate(html);
});
test("Category SSR includes cards, priority image and lazy image; no private fields", async () => {
  const { response, html } = await get("/categoria/noticias");
  assert.equal(response.status, 200);
  assert.match(html, /<h1\b[^>]*>[\s\S]*?Notícias de teste[\s\S]*?<\/h1>/);
  for (let n = 1; n <= 12; n++) assert.ok(html.includes('href="' + path(n) + '"'), path(n));
  const img = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  assert.ok(img.some((i) => i.includes('alt="Comunidade de teste 0001"') && i.includes('loading="eager"') && /fetchpriority="high"/i.test(i)));
  assert.ok(img.some((i) => i.includes('alt="Comunidade de teste 0002"') && i.includes('loading="lazy"')));
  noPrivate(html);
  assert.ok(!html.includes("https://t.me/" + slug(1)));
});
test("Home and public ranking SSR preserve card links without private projections", async () => {
  for (const page of ["/", "/grupos", "/canais"]) {
    const { response, html } = await get(page);
    assert.equal(response.status, 200);
    assert.ok(html.includes('href="' + path(2) + '"'), page);
    noPrivate(html);
    assert.ok(!html.includes("https://t.me/" + slug(2)));
  }
});
test("Pending and rejected pages return 404 without invitation or private fields", async () => {
  for (const n of [1051, 1052]) {
    const { response, html } = await get(path(n));
    assert.equal(response.status, 404);
    assert.match(html, /name="robots" content="[^"]*noindex/);
    assert.doesNotMatch(html, /rel="canonical"/);
    assert.ok(!html.includes("https://t.me/" + slug(n)));
    assert.ok(!html.includes("Comunidade de teste " + n));
    noPrivate(html);
  }
});
test("Transient failure returns 500, not an indexing removal signal", async () => {
  for (const page of ["/canal/fixture-db-error", "/categoria/fixture-db-error"]) {
    const { response, html } = await get(page);
    assert.equal(response.status, 500);
    assert.doesNotMatch(html, /name="robots" content="[^"]*noindex/);
  }
});
test("Sitemap contains all 1050 approved groups across the API cap, correct dates", async () => {
  const { response, html } = await get("/sitemap.xml");
  assert.equal(response.status, 200);
  const entries = [...html.matchAll(/<url>(.*?)<\/url>/g)].map((m) => m[1]);
  const listings = entries.filter((e) => e.includes("<loc>" + SITE + "/canal/"));
  assert.equal(listings.length, 1050);
  for (let n = 1; n <= 1050; n++) assert.ok(listings.some((e) => e.includes("<loc>" + SITE + path(n) + "</loc>")), path(n));
  assert.ok(listings[0].includes("<lastmod>2025-06-12T00:00:00.000Z</lastmod>"));
  assert.ok(!listings[1].includes("<lastmod>"));
  assert.ok(!html.includes(path(1051)) && !html.includes(path(1052)));
});
test("Sitemap fails closed if second page fails", async () => {
  await changeMode("sitemap-fail");
  try {
    const { response, html } = await get("/sitemap.xml");
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("retry-after"), "300");
    assert.ok(!html.includes("<urlset"));
  } finally { await changeMode("normal"); }
});
test("Additive migrations can lag the code without breaking home or sitemap", async () => {
  await changeMode("legacy");
  try {
    const home = await get("/");
    assert.equal(home.response.status, 200);
    assert.ok(home.html.includes('href="' + path(2) + '"'));
    const sitemap = await get("/sitemap.xml");
    assert.equal(sitemap.response.status, 200);
    assert.equal([...sitemap.html.matchAll(/<loc>https:\/\/telegruposbrasil\.com\/canal\//g)].length, 1050);
    const listings = [...sitemap.html.matchAll(/<url>(.*?)<\/url>/g)].map((m) => m[1]).filter((e) => e.includes("<loc>" + SITE + "/canal/"));
    assert.ok(listings.every((e) => !e.includes("<lastmod>")));
  } finally { await changeMode("normal"); }
});

test("Cold homepage SSR uses exactly one snapshot RPC and no individual catalog reads", async () => {
  await changeMode("normal");
  const home = await get("/");
  assert.equal(home.response.status, 200);
  assert.ok(home.html.includes('href="' + path(2) + '"'));
  assert.ok(home.html.includes("Notícias de teste"));
  noPrivate(home.html);
  const reads = await (await fetch(API + "/fixture-reads")).json();
  assert.deepEqual(reads, {snapshot: 1, categories: 0, channels: 0, counts: 0});
});

test("Public SSR keeps the menu trigger and navigation without eagerly requesting its panel", async () => {
  for (const page of ["/", "/categoria/noticias", "/grupos"]) {
    const { response, html } = await get(page);
    assert.equal(response.status, 200, page);
    assert.match(html, /<button\b[^>]*aria-label="Abrir menu"[^>]*>/, page);
    assert.ok(html.includes('href="/categorias"'), page);
    assert.ok(html.includes('href="/grupos"'), page);
    const initialResources = [...html.matchAll(/<(?:link|script)\b[^>]*>/g)].map(m => m[0]);
    assert.ok(!initialResources.some(tag => /(?:src|href)="[^"]*SideMenuPanel[^"]*"/i.test(tag)), page);
  }
});


test("Public SSR uses self-hosted WOFF2 fonts and keeps Google Ads", async () => {
  for (const page of ["/", "/categoria/noticias", path(1)]) {
    const { response, html } = await get(page);
    assert.equal(response.status, 200);
    assert.doesNotMatch(html, /fonts\.(?:googleapis|gstatic)\.com/);
    assert.match(html, /googletagmanager\.com\/gtag\/js\?id=AW-/);
  }
  const fonts = [
  {
    "filename": "inter-latin-2bab1bb73c66.woff2",
    "bytes": 32712
  },
  {
    "filename": "inter-extended-df1198fb5332.woff2",
    "bytes": 141376
  },
  {
    "filename": "jakarta-latin-783802d69fb5.woff2",
    "bytes": 17964
  },
  {
    "filename": "jakarta-extended-1268ff5c35c0.woff2",
    "bytes": 22964
  }
];
  for (const font of fonts) {
    const res = await fetch(BASE + "/fonts/" + font.filename, { signal: AbortSignal.timeout(30000) });
    assert.equal(res.status, 200, font.filename);
    const body = Buffer.from(await res.arrayBuffer());
    assert.equal(body.subarray(0, 4).toString("ascii"), "wOF2", font.filename);
    assert.equal(body.length, font.bytes, font.filename);
  }
});

test("Cold category SSR uses two reads with embedded approved cards, not a serial third read", async () => {
  await changeMode("normal");
  const { response, html } = await get("/categoria/noticias");
  assert.equal(response.status, 200);
  const reads = await (await fetch(API + "/fixture-reads")).json();
  assert.deepEqual(reads, { snapshot: 0, categories: 2, channels: 0, counts: 0 });
  const links = [...html.matchAll(/href="(\/canal\/fixture-grupo-\d+)"/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(links)], Array.from({ length: 12 }, (_, i) => path(i + 1)));
  noPrivate(html);
  assert.doesNotMatch(html, /https:\/\/t\.me\/fixture-grupo-/);
});

test("An existing empty category stays 200; missing category stays 404", async () => {
  const empty = await get("/categoria/vazia");
  assert.equal(empty.response.status, 200);
  assert.match(empty.html, /Categoria vazia/);
  assert.match(empty.html, /Nenhum canal cadastrado nesta categoria ainda/);
  const missing = await get("/categoria/fixture-missing");
  assert.equal(missing.response.status, 404);
  assert.match(missing.html, /name="robots" content="[^"]*noindex/);
  assert.doesNotMatch(missing.html, /rel="canonical"/);
});

test("Server-Timing exposes durations only on successful public documents", async () => {
  for (const page of ["/", "/categoria/noticias", path(1), "/grupos"]) {
    const { response } = await get(page);
    assert.equal(response.status, 200);
    const timing = response.headers.get("server-timing") ?? "";
    for (const name of ["tg_entry", "tg_ssr", "tg_total"]) {
      const match = timing.match(new RegExp(name + ";dur=(\\d+(?:\\.\\d+)?)"));
      assert.ok(match && Number.isFinite(Number(match[1])), page + ": " + name);
    }
  }
  for (const page of ["/categoria/fixture-missing", "/categoria/fixture-db-error", "/sitemap.xml", "/fonts/inter-latin-2bab1bb73c66.woff2"]) {
    const { response } = await get(page);
    assert.doesNotMatch(response.headers.get("server-timing") ?? "", /tg_total/);
  }
});

test("Category SSR prioritizes its second card image only when the first is a placeholder", async () => {
  await changeMode("category-image-gap");
  try {
    const { response, html } = await get("/categoria/noticias");
    assert.equal(response.status, 200);
    const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    assert.ok(!imgs.some(i => i.includes('alt="Comunidade de teste 0001"')));
    assert.ok(imgs.some(i => i.includes('alt="Comunidade de teste 0002"') && i.includes('loading="eager"') && /fetchpriority="high"/i.test(i)));
    assert.ok(imgs.some(i => i.includes('alt="Comunidade de teste 0003"') && i.includes('loading="lazy"')));
    assert.equal(imgs.filter(i => /fetchpriority="high"/i.test(i)).length, 1);
    for (let n = 1; n <= 12; n++) assert.ok(html.includes('href="' + path(n) + '"'));
    noPrivate(html);
  } finally { await changeMode("normal"); }
});
test("Adult category HTML retains lazy images and the 18+ label", async () => {
  await changeMode("category-image-adult");
  try {
    const { response, html } = await get("/categoria/noticias");
    assert.equal(response.status, 200);
    const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]).filter(i => i.includes('alt="Comunidade de teste'));
    assert.equal(imgs.length, 2);
    assert.ok(imgs.every(i => i.includes('loading="lazy"') && !/fetchpriority="high"/i.test(i)));
    assert.match(html, /\+18/);
    noPrivate(html);
  } finally { await changeMode("normal"); }
});

test("Cold detail SSR uses one database read with six approved related cards and no related invitation URLs", async () => {
  await changeMode("normal");
  const { response, html } = await get(path(1));
  assert.equal(response.status, 200);
  const reads = await (await fetch(API + "/fixture-reads")).json();
  assert.deepEqual(reads, { snapshot: 0, categories: 0, channels: 1, counts: 0 });
  const links = [...new Set([...html.matchAll(/href="(\/canal\/fixture-grupo-\d+)"/g)].map(m => m[1]))];
  assert.deepEqual(links, [2, 3, 4, 5, 6, 7].map(path));
  for (let n = 2; n <= 7; n++) assert.ok(!html.includes("https://t.me/" + slug(n)));
  assert.ok(html.includes("https://telegram.dog/" + slug(1)));
  noPrivate(html);
});

test("An approved detail with no related cards remains indexable", async () => {
  await changeMode("detail-no-related");
  try {
    const { response, html } = await get(path(1));
    assert.equal(response.status, 200);
    assert.match(html, /<h1\b[^>]*>[\s\S]*?Comunidade de teste 0001[\s\S]*?<\/h1>/);
    assert.doesNotMatch(html, /name="robots" content="[^"]*noindex/);
    assert.ok(html.includes(SITE + path(1)));
    assert.ok(!html.includes('href="' + path(2) + '"'));
  } finally { await changeMode("normal"); }
});

test("Generic landing uses one read, keeps exact count and the same first 60 approved links", async () => {
  await changeMode("normal");
  const { response, html } = await get("/links-de-grupos-do-telegram");
  assert.equal(response.status, 200);
  assert.match(html, /525 cadastro\(s\)/);
  assert.match(html, /exibindo 60/);
  const links = [...new Set([...html.matchAll(/href="(\/canal\/fixture-grupo-\d+)"/g)].map(m => m[1]))];
  assert.deepEqual(links, Array.from({ length: 60 }, (_, i) => path(2 * i + 1)));
  const reads = await (await fetch(API + "/fixture-reads")).json();
  assert.deepEqual(reads, { snapshot: 0, categories: 0, channels: 1, counts: 0 });
  noPrivate(html);
  assert.doesNotMatch(html, /https:\/\/t\.me\/fixture-grupo-/);
});

test("Specific landing uses two reads across the 1000-row cap and retains the highest relevance match", async () => {
  await changeMode("landing-late-match");
  try {
    const { response, html } = await get("/grupos-de-empregos-telegram");
    assert.equal(response.status, 200);
    assert.match(html, /2 cadastro\(s\)/);
    const links = [...new Set([...html.matchAll(/href="(\/canal\/fixture-grupo-\d+)"/g)].map(m => m[1]))];
    assert.deepEqual(links, [path(1050), path(1)]);
    const reads = await (await fetch(API + "/fixture-reads")).json();
    assert.deepEqual(reads, { snapshot: 0, categories: 0, channels: 2, counts: 0 });
    noPrivate(html);
    assert.doesNotMatch(html, /https:\/\/t\.me\/fixture-grupo-/);
  } finally { await changeMode("normal"); }
});

test("Specific landing failure on a later read returns an error instead of partial indexable content", async () => {
  await changeMode("landing-fail");
  try {
    const { response, html } = await get("/grupos-de-empregos-telegram");
    assert.equal(response.status, 500);
    assert.doesNotMatch(html, /name="robots" content="[^"]*noindex/);
  } finally { await changeMode("normal"); }
});
