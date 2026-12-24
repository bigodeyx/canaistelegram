import { z } from "zod";

const category = z.strictObject({
  id: z.string(), slug: z.string(), name: z.string(), description: z.string().nullable(),
  icon: z.string().nullable(), is_adult: z.boolean(), sort_order: z.number(), created_at: z.string(),
});
const card = z.strictObject({
  id: z.string(), slug: z.string(), title: z.string(), description: z.string(),
  type: z.string(), status: z.literal("approved"), votes_up: z.number(), views: z.number(),
  is_adult: z.literal(false), is_featured: z.boolean(), is_editorial: z.boolean(),
  featured_until: z.string().nullable(), image_url: z.string().nullable(),
  category: z.strictObject({ name: z.string(), slug: z.string() }).nullable(),
});
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const snapshot = z.strictObject({
  categories: z.array(category),
  featured: z.array(card).max(6),
  popular: z.array(card).max(8),
  recent: z.array(card).max(8),
  counts: z.strictObject({ channels: count, groups: count, views: count }),
});
export type HomepageSnapshot = z.infer<typeof snapshot>;

// Missing additive function is the only fallback. Real errors and malformed
// responses must not silently render a partially empty page.
export async function loadHomepageSnapshot(
  request: () => PromiseLike<{ data: unknown; error: { code?: string } | null }>,
): Promise<HomepageSnapshot | null> {
  const { data, error } = await request();
  if (error?.code === "PGRST202") return null;
  if (error) throw error;
  return snapshot.parse(data);
}
