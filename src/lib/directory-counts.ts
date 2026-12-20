export type DirectoryCounts = { channels: number; groups: number; views: number };

type AggregateResponse = {
  data: DirectoryCounts[] | null;
  error: { code?: string } | null;
};

// Only fall back when PostgREST cannot find the new function in the schema cache
// (e.g. code synchronized before the additive migration). Real failures propagate.
export async function loadDirectoryCounts(
  aggregate: () => PromiseLike<AggregateResponse>,
  legacy: () => Promise<DirectoryCounts>,
): Promise<DirectoryCounts> {
  const { data, error } = await aggregate();
  if (error) {
    if (error.code === "PGRST202") return legacy();
    throw error;
  }
  if (
    data?.length !== 1 ||
    !Number.isSafeInteger(data[0].channels) ||
    !Number.isSafeInteger(data[0].groups) ||
    !Number.isSafeInteger(data[0].views) ||
    data[0].channels < 0 ||
    data[0].groups < 0
  ) {
    throw new Error("Invalid approved directory counts");
  }
  return data[0];
}

// Temporary rollout compatibility: paginate instead of assuming the API sends
// the entire catalog. A stable order prevents arbitrary ordering between pages.
export async function sumDirectoryViews(
  page: (from: number, to: number) => Promise<{ views: number | null }[]>,
): Promise<number> {
  const pageSize = 500;
  let sum = 0;
  for (let from = 0; ; from += pageSize) {
    const rows = await page(from, from + pageSize - 1);
    for (const row of rows) sum += row.views ?? 0;
    if (rows.length < pageSize) return sum;
  }
}
