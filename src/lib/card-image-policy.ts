// Above-the-fold candidate: only the first non-adult category card can opt in.
// Keep all other card images lazy; layout is reserved by their existing cover.
export function cardImageAttributes(priority: boolean) {
  return priority
    ? { loading: "eager", fetchPriority: "high", decoding: "auto" } as const
    : { loading: "lazy", decoding: "async" } as const;
}
