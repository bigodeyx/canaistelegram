/**
 * Selection rules for the public ranking lists (Mais votados / Mais recentes /
 * Mais acessados).
 *
 * The lists must reflect the real top of the directory, so they include every
 * approved community that is safe to show publicly — groups AND channels —
 * and never communities marked as adult.
 */

export type DirectoryRow = {
  status?: string | null;
  type?: string | null;
  is_adult?: boolean | null;
};

/** Rows shown publicly must be approved and explicitly not adult. */
export function isPublicRankingRow(row: DirectoryRow): boolean {
  return row.status === "approved" && row.is_adult === false;
}

/**
 * Upper bound for a ranking list. It must stay above the number of public rows
 * so the list never hides a community that belongs at the top.
 */
export const PUBLIC_RANKING_LIMIT = 200;

/** Keeps only the rows that are allowed in a public ranking list. */
export function publicRankingRows<T extends DirectoryRow>(rows: T[]): T[] {
  return rows.filter(isPublicRankingRow);
}
