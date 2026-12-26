// Explicit projections for public catalog cards. Do not fetch owner, moderation,
// payment or invitation-link fields into public loader/query caches.
// The public ranking also checks status locally; SQL still filters approved rows.
// These projections minimize returned data, not database/API permissions.
export const PUBLIC_CHANNEL_CARD_COLUMNS =
  "id,slug,title,description,type,status,votes_up,views,is_adult,is_featured,is_editorial,featured_until,image_url" as const;

export const PUBLIC_CHANNEL_CARD_SELECT = `${PUBLIC_CHANNEL_CARD_COLUMNS},category:categories(name,slug)` as const;
export const PUBLIC_CHANNEL_CARD_WITH_SORT_SELECT =
  `${PUBLIC_CHANNEL_CARD_COLUMNS},category:categories(name,slug,sort_order)` as const;

// Category cards do not display each channel's description or type. Keep the
// category's own description and the fields used for card display/ranking.
export const PUBLIC_CATEGORY_CARD_COLUMNS =
  "id,slug,title,status,votes_up,views,is_adult,is_featured,is_editorial,featured_until,image_url" as const;
export const PUBLIC_CATEGORY_WITH_CHANNELS_SELECT =
  `id,name,slug,description,is_adult,channels(${PUBLIC_CATEGORY_CARD_COLUMNS})` as const;

// The invitation belongs only to the approved detail row, never related cards.
export const PUBLIC_CHANNEL_RELATED_COLUMNS = "slug,title,image_url,is_adult,type,votes_up,views" as const;
export const PUBLIC_CHANNEL_DETAIL_SELECT =
  `slug,title,description,image_url,type,is_adult,telegram_url,votes_up,votes_down,views,created_at,category_id,category:categories(name,slug,is_adult,related:channels(${PUBLIC_CHANNEL_RELATED_COLUMNS}))` as const;
