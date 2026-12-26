import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PUBLIC_CHANNEL_CARD_SELECT, PUBLIC_CHANNEL_CARD_WITH_SORT_SELECT, PUBLIC_CATEGORY_WITH_CHANNELS_SELECT, PUBLIC_CHANNEL_DETAIL_SELECT, PUBLIC_CHANNEL_RELATED_COLUMNS } from "./public-channel-fields";

test("Public cards fetch only the approved catalog field allowlist", () => {
  const fields =
    "id,slug,title,description,type,status,votes_up,views,is_adult,is_featured,is_editorial,featured_until,image_url";
  assert.equal(PUBLIC_CATEGORY_WITH_CHANNELS_SELECT, "id,name,slug,description,is_adult,channels(id,slug,title,status,votes_up,views,is_adult,is_featured,is_editorial,featured_until,image_url)");
  assert.equal(PUBLIC_CHANNEL_CARD_SELECT, fields + ",category:categories(name,slug)");
  assert.equal(
    PUBLIC_CHANNEL_CARD_WITH_SORT_SELECT,
    fields + ",category:categories(name,slug,sort_order)",
  );
});

test("Public projection excludes private fields and wildcards", () => {
  for (const projection of [PUBLIC_CHANNEL_CARD_SELECT, PUBLIC_CHANNEL_CARD_WITH_SORT_SELECT, PUBLIC_CATEGORY_WITH_CHANNELS_SELECT]) {
    assert.doesNotMatch(
      projection,
      /\*|submitter_email|user_id|rejection_reason|telegram_url|payment_reference|refund_reason|clicks/,
    );
  }
});

const routes = [
  "index.tsx",
  "$landing.tsx",
  "canais.tsx",
  "grupos.tsx",
  "telegram-vazados.tsx",
  "grupos-telegram.$slug.tsx",
  "melhores-canais.$slug.tsx",
  "grupos-telegram-brasil.tsx",
  "categoria.$slug.tsx"
];

for (const route of routes) {
  test(`${route} uses explicit projections for public channel cards`, () => {
    const source = readFileSync(new URL(`../routes/${route}`, import.meta.url), "utf8");
    const symbol = route === "grupos-telegram-brasil.tsx"
      ? "PUBLIC_CHANNEL_CARD_WITH_SORT_SELECT"
      : route === "categoria.$slug.tsx" ? "PUBLIC_CATEGORY_WITH_CHANNELS_SELECT" : "PUBLIC_CHANNEL_CARD_SELECT";
    assert.doesNotMatch(source, /\.select\(\s*["']\*,\s*category:/);
    if (route === "$landing.tsx") {
      assert.ok(source.includes(`const select = ${symbol}`));
      assert.ok(source.includes('.select(select, includeCount ? { count: "exact" } : undefined)'));
    } else {
      assert.ok(source.includes(`.select(${symbol})`));
    }
  });
}

test("Detail projection exposes only its own invitation, never related invitations or private fields", () => {
  assert.equal(PUBLIC_CHANNEL_RELATED_COLUMNS, "slug,title,image_url,is_adult,type,votes_up,views");
  assert.equal(PUBLIC_CHANNEL_DETAIL_SELECT, "slug,title,description,image_url,type,is_adult,telegram_url,votes_up,votes_down,views,created_at,category_id,category:categories(name,slug,is_adult,related:channels(" + PUBLIC_CHANNEL_RELATED_COLUMNS + "))");
  assert.equal(PUBLIC_CHANNEL_DETAIL_SELECT.split("telegram_url").length, 2);
  assert.doesNotMatch(PUBLIC_CHANNEL_DETAIL_SELECT, /\*|submitter_email|user_id|rejection_reason|payment_reference|refund_reason|clicks/);
  const route = readFileSync(new URL("../routes/canal.$slug.tsx", import.meta.url), "utf8");
  assert.ok(route.includes(".select(PUBLIC_CHANNEL_DETAIL_SELECT)"));
  assert.ok(route.includes('.eq("category.related.status", "approved")'));
  assert.ok(route.includes('.neq("category.related.slug", slug)'));
  assert.ok(route.includes('.limit(6, { referencedTable: "category.related" })'));
});
