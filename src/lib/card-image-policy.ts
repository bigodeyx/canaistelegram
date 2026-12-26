// Select at most one actual image within the first two category cards.
// If the first card is a placeholder, the second can be the LCP candidate.
// Never prioritize adult content or images farther down the list.
export function categoryPriorityImageIndex(
  cards: readonly { image_url?: string | null; is_adult?: boolean }[],
  isAdultCategory: boolean,
): number {
  if (isAdultCategory) return -1;
  return cards.slice(0, 2).findIndex((card) => !card.is_adult && !!card.image_url?.trim());
}

// Keep all other card images lazy; layout is reserved by their existing cover.
export function cardImageAttributes(priority: boolean) {
  return priority
    ? { loading: "eager", fetchPriority: "high", decoding: "auto" } as const
    : { loading: "lazy", decoding: "async" } as const;
}

// Only connect early to the existing first-party-managed public image storage.
// Never open speculative connections to user-provided or adult image hosts.
const PUBLIC_COVER_ORIGIN = "https://iuetzlamtavermiutwhs.supabase.co";

export function categoryPriorityImageOrigin(
  cards: readonly { image_url?: string | null; is_adult?: boolean }[],
  isAdultCategory: boolean,
): string | undefined {
  const index = categoryPriorityImageIndex(cards, isAdultCategory);
  if (index < 0) return undefined;
  try {
    const url = new URL(cards[index].image_url!);
    if (url.origin === PUBLIC_COVER_ORIGIN &&
        !url.username && !url.password &&
        url.pathname.startsWith("/storage/v1/object/public/")) {
      return url.origin;
    }
  } catch {
    // Relative URLs and malformed URLs need no external preconnect.
  }
  return undefined;
}
