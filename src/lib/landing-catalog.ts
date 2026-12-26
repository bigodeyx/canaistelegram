import type { Landing } from "./landings";
import { normalizedLandingTerms, selectLandingEntries } from "./landing-selection";

export const LANDING_CARD_LIMIT = 60;
export const LANDING_SCAN_PAGE_SIZE = 1000;

type Entry = Parameters<typeof selectLandingEntries>[0][number];
type Page<T> = { rows: T[]; count: number | null };
type ReadPage<T> = (from: number, to: number, count: boolean) => Promise<Page<T>>;

// The reader must apply approved, audience and type filters and keep the existing
// votes_up DESC, id ASC ordering. Request exact count only on the first read.
// Advance by the actual number of rows returned, not the requested page size.
export async function loadLandingCatalog<T extends Entry>(landing: Landing, readPage: ReadPage<T>) {
  const needsRelevance = normalizedLandingTerms(landing).length > 0;
  const pageSize = needsRelevance ? LANDING_SCAN_PAGE_SIZE : LANDING_CARD_LIMIT;
  const first = await readPage(0, pageSize - 1, true);
  const total = first.count;
  if (total === null || !Number.isSafeInteger(total) || total < 0) {
    throw new Error("Missing exact approved landing count");
  }

  const target = needsRelevance ? total : Math.min(total, LANDING_CARD_LIMIT);
  const pool = [...first.rows];
  while (pool.length < target) {
    const from = pool.length;
    const next = await readPage(from, Math.min(from + pageSize, target) - 1, false);
    // Never serve an incomplete relevance scan as a valid page after a failure
    // or an inconsistent response (e.g. a concurrent catalogue removal).
    if (!next.rows.length) throw new Error("Incomplete approved landing catalogue");
    pool.push(...next.rows);
  }
  const matched = selectLandingEntries(pool, landing);
  return {
    items: matched.slice(0, LANDING_CARD_LIMIT),
    matchedCount: needsRelevance ? matched.length : total,
  };
}
