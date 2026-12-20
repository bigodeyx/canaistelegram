import type { SitemapChannel } from "./sitemap";

type SitemapPageRow = SitemapChannel & { id: string };
type PageError = { code?: string; message?: string };
type PageResult = { data: SitemapPageRow[] | null; error: PageError | null };

function missingContentColumn(error: PageError): boolean {
  return (error.code === "42703" || error.code === "PGRST204") &&
    !!error.message?.includes("content_updated_at");
}

// Keyset pagination by immutable ID avoids reordering when votes, visits or
// content are updated during a multipage read. The data is still subject to
// concurrent insertions/removals; this is not a single database snapshot.
export async function readSitemapChannels(
  fetchPage: (cursor: string | null, includeLastmod: boolean, limit: number) => Promise<PageResult>,
  block = 1000,
): Promise<SitemapChannel[]> {
  const all: SitemapChannel[] = [];
  let cursor: string | null = null;
  let includeLastmod = true;
  for (;;) {
    const { data, error } = await fetchPage(cursor, includeLastmod, block);
    if (error) {
      // Safe rollout if the schema migration has not yet arrived: retain
      // every URL but omit dates. Do not hide any unrelated database error.
      if (cursor === null && includeLastmod && missingContentColumn(error)) {
        includeLastmod = false;
        continue;
      }
      throw error;
    }
    if (data === null) throw new Error("Sitemap page returned no data");
    for (const row of data) {
      if (cursor !== null && row.id <= cursor) throw new Error("Sitemap pagination did not advance");
      cursor = row.id;
      all.push({ slug: row.slug, content_updated_at: includeLastmod ? row.content_updated_at : null });
    }
    if (data.length < block) return all;
  }
}
