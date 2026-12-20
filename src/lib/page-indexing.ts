// Indexing rules shared by every public page that depends on loaded data.
// A page that does not exist answers 404, is not indexable and has no canonical.
// A page whose data failed to load answers 5xx and must never claim "not found"
// or ask search engines to drop it.

export type LoadStatus = "pending" | "success" | "error" | "notFound";

type FallbackHead = { meta: Array<Record<string, string>> };

export const NOINDEX = { name: "robots", content: "noindex,follow" } as const;

export function notFoundHead(title: string): FallbackHead {
  return { meta: [{ title }, { ...NOINDEX }] };
}

export function unavailableHead(): FallbackHead {
  return { meta: [{ title: "Página temporariamente indisponível | GruposTelegram" }] };
}

/** Head to use when the page has no loaded data; null when it loaded. */
export function fallbackHead(
  status: LoadStatus,
  loaded: boolean,
  notFoundTitle: string,
): FallbackHead | null {
  if (loaded) return null;
  return status === "notFound" ? notFoundHead(notFoundTitle) : unavailableHead();
}

/** Page number of a paginated index: only the canonical form of an integer >= 2. */
export function parsePageParam(raw: string): number | null {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const page = Number(raw);
  return Number.isSafeInteger(page) && page >= 2 ? page : null;
}
