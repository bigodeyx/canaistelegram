import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

test("public SEO addresses use the requested public domain with www", () => {
  const routes = fileURLToPath(new URL("../routes/", import.meta.url));
  const files = readdirSync(routes).filter((file) => file.endsWith(".tsx"));
  let addressCount = 0;
  for (const file of files) {
    const source = readFileSync(`${routes}/${file}`, "utf8");
    const addresses = source.match(/https:\/\/(?:www\.)?(?:canaistelegram\.online|telegruposbrasil\.com)/g) ?? [];
    for (const address of addresses) {
      assert.equal(address, "https://www.telegruposbrasil.com", file);
      addressCount++;
    }
  }
  assert.ok(addressCount > 0, "SEO routes must declare public addresses");
  const index = readFileSync(new URL("../components/AllChannelsIndex.tsx", import.meta.url), "utf8");
  assert.ok(index.includes('"https://www.telegruposbrasil.com/todos-os-canais"'));
});