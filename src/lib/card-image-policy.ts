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
