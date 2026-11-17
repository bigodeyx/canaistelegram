export type SortKey = "top" | "new" | "popular";

export type OrderSpec = { column: string; ascending: boolean }[];

/**
 * Ordering rules for the directory lists.
 * Every rule ends with a deterministic tie-breaker so two groups with the same
 * score never swap places between one page load and the next.
 */
export function orderFor(sort: SortKey): OrderSpec {
  switch (sort) {
    case "new":
      return [
        { column: "created_at", ascending: false },
        { column: "votes_up", ascending: false },
        { column: "title", ascending: true },
      ];
    case "popular":
      return [
        { column: "views", ascending: false },
        { column: "votes_up", ascending: false },
        { column: "title", ascending: true },
      ];
    case "top":
    default:
      return [
        { column: "votes_up", ascending: false },
        { column: "views", ascending: false },
        { column: "title", ascending: true },
      ];
  }
}

export type SortableChannel = {
  votes_up: number;
  views: number;
  created_at: string;
  title: string;
};

const numeric = (value: number | null | undefined) => value ?? 0;

/** Same ordering as `orderFor`, applied in memory. */
export function sortChannels<T extends SortableChannel>(rows: T[], sort: SortKey): T[] {
  const spec = orderFor(sort);
  return [...rows].sort((a, b) => {
    for (const { column, ascending } of spec) {
      const left = a[column as keyof T];
      const right = b[column as keyof T];
      let compare = 0;
      if (typeof left === "number" || typeof right === "number") {
        compare = numeric(left as number) - numeric(right as number);
      } else {
        compare = String(left ?? "").localeCompare(String(right ?? ""), "pt-BR");
      }
      if (compare !== 0) return ascending ? compare : -compare;
    }
    return 0;
  });
}

/** Applies the ordering rules to a Supabase query builder. */
export function applyOrder<Q extends { order: (column: string, options: { ascending: boolean }) => Q }>(
  query: Q,
  sort: SortKey,
): Q {
  return orderFor(sort).reduce((current, { column, ascending }) => current.order(column, { ascending }), query);
}
