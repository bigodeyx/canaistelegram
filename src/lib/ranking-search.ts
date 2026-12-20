type RankingSearchRow = {
  title: string;
  description: string | null;
  category?: { slug: string } | null;
};

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

// Preserve the existing title/description search and category filter, but
// normalize each row once when the query data changes, not per keystroke.
export function buildRankingSearchIndex<T extends RankingSearchRow>(rows: readonly T[]) {
  return rows.map((row) => ({
    row,
    text: normalize(`${row.title} ${row.description}`),
  }));
}

export function filterRankingSearchIndex<T extends RankingSearchRow>(
  index: readonly { row: T; text: string }[],
  query: string,
  category: string,
): T[] {
  const normalized = normalize(query);
  return index
    .filter(({ row, text }) => (!category || row.category?.slug === category) &&
      (!query.trim() || text.includes(normalized)))
    .map(({ row }) => row);
}
