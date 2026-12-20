// One rule for "this group is highlighted now", shared by the homepage, the cards,
// the profile and the admin. Editorial highlights are permanent and chosen by an
// admin; paid ones run until a date. Both require an approved group.

export type HighlightFields = {
  status?: string | null;
  is_editorial?: boolean | null;
  featured_until?: string | null;
  /** Flag derived by the database on the last write; stale after a paid period ends. */
  is_featured?: boolean | null;
};

export function paidHighlightRunning(c: HighlightFields, now: Date = new Date()): boolean {
  return !!c.featured_until && new Date(c.featured_until).getTime() > now.getTime();
}

export function isHighlighted(c: HighlightFields, now: Date = new Date()): boolean {
  if (c.status != null && c.status !== "approved") return false;
  // Lists that did not load the dated fields fall back to the stored flag.
  if (c.is_editorial === undefined && c.featured_until === undefined) return !!c.is_featured;
  return !!c.is_editorial || paidHighlightRunning(c, now);
}

/** Filter for public lists: approved is applied by the caller, this adds the highlight rule. */
export function highlightFilter(now: Date = new Date()): string {
  return `is_editorial.eq.true,featured_until.gt.${now.toISOString()}`;
}

export type BoostOrder = {
  status: string;
  created_at: string;
  activated_at?: string | null;
  expires_at?: string | null;
};

export type BoostOrderLabel =
  | "awaiting_payment"
  | "order_expired"
  | "paid_awaiting_approval"
  | "running"
  | "ended"
  | "refund_requested"
  | "refunded";

/** What an order means for its owner and for the admin; order history, not public placement. */
export function boostOrderLabel(b: BoostOrder, now: Date = new Date()): BoostOrderLabel {
  if (b.status === "refunded") return "refunded";
  if (b.status === "refund_requested") return "refund_requested";
  if (b.status === "paid") {
    if (!b.activated_at) return "paid_awaiting_approval";
    return b.expires_at && new Date(b.expires_at).getTime() > now.getTime() ? "running" : "ended";
  }
  if (b.status === "expired") return "order_expired";
  return "awaiting_payment";
}

export const BOOST_ORDER_TEXT: Record<BoostOrderLabel, string> = {
  awaiting_payment: "Aguardando pagamento",
  order_expired: "Pix vencido",
  paid_awaiting_approval: "Pago — aguardando aprovação",
  running: "Em destaque",
  ended: "Destaque encerrado",
  refund_requested: "Reembolso solicitado",
  refunded: "Reembolsado",
};

/** A paid order whose days were not used yet can be refunded at the owner's request. */
export function canRequestRefund(b: BoostOrder, channelStatus: string): boolean {
  return b.status === "paid" && !b.activated_at && channelStatus !== "approved";
}
