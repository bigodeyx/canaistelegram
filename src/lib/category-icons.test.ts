import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Hash } from "lucide-react";
import { getCategoryIcon } from "./category-icons";

// Classes observed on the production category cards on 20/12/2026. Verify
// rendered SVG identity and dimensions, not just whether a map entry exists.
const categories = [
  ["noticias", "Newspaper", "newspaper"],
  ["tecnologia", "Cpu", "cpu"],
  ["cripto", "Bitcoin", "bitcoin"],
  ["educacao", "GraduationCap", "graduation-cap"],
  ["memes", "Laugh", "laugh"],
  ["filmes", "Film", "film"],
  ["jogos", "Gamepad2", "gamepad-2"],
  ["musica", "Music", "music"],
  ["esportes", "Trophy", "trophy"],
  ["receitas", "UtensilsCrossed", "utensils-crossed"],
  ["saude", "HeartPulse", "heart-pulse"],
  ["negocios", "Briefcase", "briefcase"],
  ["religiao", "Sparkles", "sparkles"],
  ["promocoes", "Tag", "tag"],
  ["adulto-geral", "Flame", "flame"],
  ["adulto-amadoras", "Flame", "flame"],
  ["adulto-casais", "Flame", "flame"],
  ["adulto-vendas", "Flame", "flame"],
  ["adulto-lgbt", "Flame", "flame"],
  ["adulto-fetiches", "Flame", "flame"],
] as const;

for (const [slug, icon, svgClass] of categories) {
  test(`preserves the published SVG for ${slug}`, () => {
    const html = renderToStaticMarkup(createElement(getCategoryIcon(icon), { className: "h-5 w-5" }));
    assert.match(html, /<svg\b/);
    assert.ok(html.includes(`lucide-${svgClass}`));
    assert.ok(html.includes("h-5 w-5"));
    assert.ok(html.includes('width="24"'));
  });
}

test("Lucide alias names resolve to the same icon", () => {
  assert.equal(getCategoryIcon("NewspaperIcon"), getCategoryIcon("Newspaper"));
  assert.equal(getCategoryIcon("LucideNewspaper"), getCategoryIcon("Newspaper"));
  assert.equal(getCategoryIcon("Gamepad2Icon"), getCategoryIcon("Gamepad2"));
});

test("unknown and missing category icons safely fall back to Hash", () => {
  for (const name of [null, undefined, "", "UnknownIcon", "constructor", "__proto__", "toString"]) {
    assert.equal(getCategoryIcon(name), Hash);
  }
});

test("all category displays use the shared explicit resolver", () => {
  for (const component of ["CategoryCard", "SideMenuPanel", "RelatedLinksHub"]) {
    const source = readFileSync(new URL(`../components/${component}.tsx`, import.meta.url), "utf8");
    assert.ok(source.includes("getCategoryIcon(c.icon)"), component);
    assert.doesNotMatch(source, /import\s+\*\s+as\s+\w+\s+from\s+["']lucide-react["']/);
  }
});

test("menu trigger keeps panel behind a dynamic import and uses explicit icons", () => {
  const source = readFileSync(new URL("../components/SideMenu.tsx", import.meta.url), "utf8");
  assert.match(source, /await import\("\.\/SideMenuPanel"\)/);
  assert.doesNotMatch(source, /from\s+["']\.\/SideMenuPanel["']/);
  assert.doesNotMatch(source, /import\s+\*\s+as\s+\w+\s+from\s+["']lucide-react["']/);
});
