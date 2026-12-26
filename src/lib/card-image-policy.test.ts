import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cardImageAttributes, categoryPriorityImageIndex, categoryPriorityImageOrigin } from "./card-image-policy";

test("ordinary card images retain lazy loading and decode asynchronously", () => {
  assert.deepEqual(cardImageAttributes(false), { loading: "lazy", decoding: "async" });
});
test("only an opted-in image requests eager high priority", () => {
  assert.deepEqual(cardImageAttributes(true), { loading: "eager", fetchPriority: "high", decoding: "auto" });
});
test("card layout keeps the cover's original aspect ratio, image links and CTA", () => {
  const source = readFileSync(new URL("../components/ChannelCard.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.match(css, /\.channel-card-cover\s*\{\s*@apply relative block aspect-\[16\/10\] w-full overflow-hidden;/);
  assert.equal((source.match(/to="\/canal\/\$slug"/g) ?? []).length, 2);
  assert.ok(source.includes("alt={c.title}"));
  assert.ok(source.includes("cardImageAttributes(priorityImage)"));
  assert.ok(source.includes("isHighlighted(c)"));
});
test("category uses the bounded image policy and ranking keeps all 200", () => {
  const category = readFileSync(new URL("../routes/categoria.$slug.tsx", import.meta.url), "utf8");
  const groups = readFileSync(new URL("../routes/grupos.tsx", import.meta.url), "utf8");
  assert.ok(category.includes("categoryPriorityImageIndex(channels, cat.is_adult)"));
  assert.ok(category.includes("priorityImage={index === priorityImageIndex}"));
  assert.ok(groups.includes('filtered.map((c) => <ChannelCard'));
  assert.ok(groups.includes("query.limit(PUBLIC_RANKING_LIMIT)"));
  assert.doesNotMatch(groups, /priorityImage=/);
});

// Compare the old utility tokens to the compact shared classes. Interactive
// custom utilities stay directly on the card to preserve their cascade.
test("compact card classes retain every original utility", () => {
  const source = readFileSync(new URL("../components/ChannelCard.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  const classes = [
  [
    "group channel-card hover:-translate-y-0.5 hover:shadow-elevated",
    "relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition"
  ],
  [
    "channel-card-ribbon",
    "pointer-events-none absolute -right-10 top-4 z-10 w-36 rotate-45 bg-primary py-1 text-center text-[11px] font-bold uppercase tracking-wider text-primary-foreground shadow-md"
  ],
  [
    "channel-card-cover bg-gradient-hero",
    "relative block aspect-[16/10] w-full overflow-hidden"
  ],
  [
    "channel-card-img group-hover:scale-105",
    "h-full w-full object-cover transition"
  ],
  [
    "channel-card-placeholder bg-gradient-hero",
    "flex h-full w-full items-center justify-center"
  ],
  [
    "channel-card-adult",
    "absolute left-2 top-2 rounded-md bg-adult px-1.5 py-0.5 text-[10px] font-bold text-adult-foreground shadow"
  ],
  [
    "channel-card-body",
    "flex flex-1 flex-col items-center gap-1 px-4 pt-4 pb-3 text-center"
  ],
  [
    "channel-card-title",
    "line-clamp-1 font-display text-sm font-bold uppercase tracking-wide"
  ],
  [
    "channel-card-category",
    "text-xs text-muted-foreground"
  ],
  [
    "channel-card-stats",
    "mt-1 flex items-center gap-3 text-xs text-muted-foreground"
  ],
  [
    "channel-card-stat",
    "inline-flex items-center gap-1"
  ],
  [
    "channel-card-actions",
    "px-3 pb-3"
  ],
  [
    "channel-card-cta hover:opacity-90",
    "block w-full rounded-md bg-primary py-2.5 text-center text-sm font-bold uppercase tracking-wider text-primary-foreground transition"
  ]
];
  for (const [markupClass, utilities] of classes) {
    const cssClass = markupClass.split(" ").find((name) => name.startsWith("channel-card"));
    assert.ok(source.includes(`className="${markupClass}"`), markupClass);
    assert.ok(css.includes(`.${cssClass} { @apply ${utilities}; }`), cssClass);
  }
});

test("first two cards have a single priority candidate, without changing their order", () => {
  const image = { image_url: "/cover.webp", is_adult: false };
  const placeholder = { image_url: null, is_adult: false };
  assert.equal(categoryPriorityImageIndex([image, image, image], false), 0);
  assert.equal(categoryPriorityImageIndex([placeholder, image, image], false), 1);
  assert.equal(categoryPriorityImageIndex([placeholder, placeholder, image], false), -1);
  assert.equal(categoryPriorityImageIndex([placeholder], false), -1);
  assert.equal(categoryPriorityImageIndex([], false), -1);
  assert.equal(categoryPriorityImageIndex([{ image_url: " " }, image], false), 1);
});
test("adult categories and adult card images never receive high priority", () => {
  const image = { image_url: "/cover.webp", is_adult: false };
  const adult = { image_url: "/adult.webp", is_adult: true };
  assert.equal(categoryPriorityImageIndex([image, image], true), -1);
  assert.equal(categoryPriorityImageIndex([adult, image], false), 1);
  assert.equal(categoryPriorityImageIndex([adult, adult], false), -1);
});

test("category preconnect is limited to the priority image in managed public storage", () => {
  const managed = { image_url: "https://iuetzlamtavermiutwhs.supabase.co/storage/v1/object/public/channel-images/image.webp" };
  const external = { image_url: "https://example.com/image.webp" };
  const origin = "https://iuetzlamtavermiutwhs.supabase.co";
  assert.equal(categoryPriorityImageOrigin([managed], false), origin);
  assert.equal(categoryPriorityImageOrigin([{}, managed], false), origin);
  assert.equal(categoryPriorityImageOrigin([managed], true), undefined);
  assert.equal(categoryPriorityImageOrigin([{ ...managed, is_adult: true }], false), undefined);
  assert.equal(categoryPriorityImageOrigin([external, managed], false), undefined);
  assert.equal(categoryPriorityImageOrigin([{}, {}, managed], false), undefined);
  for (const image_url of ["/cover.webp", "not a url", "http://iuetzlamtavermiutwhs.supabase.co/storage/v1/object/public/channel-images/image.webp", origin + "/storage/v1/object/sign/secret", "https://iuetzlamtavermiutwhs.supabase.co.example.com/storage/v1/object/public/cover.webp"]) {
    assert.equal(categoryPriorityImageOrigin([{ image_url }], false), undefined);
  }
});

test("category head uses a single optional managed-origin hint without changing canonical", () => {
  const category = readFileSync(new URL("../routes/categoria.$slug.tsx", import.meta.url), "utf8");
  assert.ok(category.includes("categoryPriorityImageOrigin(cat.channels, cat.is_adult)"));
  assert.ok(category.includes('{ rel: "canonical", href: url }'));
  assert.ok(category.includes('{ rel: "preconnect", href: loaderData.priorityImageOrigin }'));
});
