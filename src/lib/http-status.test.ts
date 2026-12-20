// Checks the real HTTP answers of the running site, so a missing page can never
// go back to answering 200. Runs against CHECK_BASE_URL (default: the local dev
// server) and is skipped when that server is not reachable.
import { test } from "node:test";
import assert from "node:assert/strict";

const BASE = process.env["CHECK_BASE_URL"] ?? "http://localhost:8080";
const SITE = "https://telegruposbrasil.com";

async function reachable() {
  try {
    await fetch(`${BASE}/robots.txt`, { signal: AbortSignal.timeout(3000) });
    return true;
  } catch {
    return false;
  }
}
const up = await reachable();
if (!up && process.env["REQUIRE_HTTP_SERVER"] === "1") throw new Error("Required HTTP test server is unreachable");

async function page(path: string) {
  const res = await fetch(`${BASE}${path}`, { redirect: "manual" });
  const html = await res.text();
  return {
    status: res.status,
    robots: [...html.matchAll(/name="robots" content="([^"]*)"/g)].map((m) => m[1]),
    canonical: [...html.matchAll(/rel="canonical" href="([^"]*)"/g)].map((m) => m[1]),
  };
}

const MISSING = [
  "/canal/nao-existe-xyz",
  "/categoria/nao-existe-xyz",
  "/melhores-canais/nao-existe-xyz",
  "/grupos-telegram/nao-existe-xyz",
  "/blog/nao-existe-xyz",
  "/tema-que-nao-existe",
  "/a/b/c",
  "/todos-os-canais/pagina/1",
  "/todos-os-canais/pagina/02",
  "/todos-os-canais/pagina/abc",
  "/todos-os-canais/pagina/99999",
];

for (const path of MISSING) {
  test(`Inexistente responde 404, sem indexação e sem canonical: ${path}`, { skip: !up }, async () => {
    const p = await page(path);
    assert.equal(p.status, 404);
    assert.ok(p.robots.some((r) => r?.includes("noindex")), "noindex");
    assert.deepEqual(p.canonical, []);
  });
}

const VALID = ["/", "/grupos", "/canais", "/categorias", "/categoria/noticias", "/melhores-canais/noticias", "/grupos-telegram/noticias", "/todos-os-canais", "/todos-os-canais/pagina/2", "/blog"];

for (const path of VALID) {
  test(`Página válida responde 200, indexável e com canonical próprio: ${path}`, { skip: !up }, async () => {
    const p = await page(path);
    assert.equal(p.status, 200);
    assert.equal(p.robots.some((r) => r?.includes("noindex")), false);
    assert.deepEqual(p.canonical, [`${SITE}${path}`]);
  });
}

test("Sitemap responde 200 sem endereços repetidos", { skip: !up }, async () => {
  const res = await fetch(`${BASE}/sitemap.xml`);
  assert.equal(res.status, 200);
  const locs = [...(await res.text()).matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length > 100);
  assert.equal(new Set(locs).size, locs.length);
  assert.ok(locs.every((l) => l?.startsWith(`${SITE}/`)));
});
