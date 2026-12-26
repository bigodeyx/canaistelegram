# Project conventions

- Use WiinPay v2 /payment/create (api_key in JSON, value in reais) and /payment/list/{paymentId} (Bearer authentication), not the legacy transaction API; normalize statuses and retain legacy secret names and the webhook URL to preserve configured callbacks.

- Keep thematic landing content in the shared landing catalogue and render it through the dynamic public route, so each topic has one canonical page.
- Apply landing relevance and audience filters through the pure landing-selection module; never fill a thematic list with unrelated entries or relax its audience filters to hide an empty result.
- Keep canonical URLs on leaf routes using the user-requested public origin; page titles belong in the route's meta array. Canonicals, Open Graph URLs, structured data and sitemap/robots URLs must agree with that primary domain to avoid redirecting canonical targets.
- Keep the blog listing in its index leaf route, not an article parent, so article heads do not inherit a second canonical URL or the listing page content.
- Keep admin channel editing in its dedicated dialog, updating only editable content through the authenticated client and existing RLS; preserve slugs, ownership, moderation status and paid promotion fields to avoid changing unrelated state.
- Derive homepage directory counters through the pure directory-stats module; distinguish measured approved-row counts from explicitly labeled member and access estimates so estimates are not presented as measurements.
- Keep the agent (MCP) server in src/lib/mcp with OAuth-verified, caller-scoped database access; never use admin keys there so existing RLS stays the authority.

- Public listing routes prefetch their queries in the route loader (queryOptions + prefetchQuery) with the router SSR-query integration, so pages render complete and do not shift layout.
- Public data routes throw notFound() for a missing record and rethrow query errors, and take their fallback head from src/lib/page-indexing, so a missing page answers 404 without indexing and a temporary failure answers 5xx without looking missing.
- Moderation status, highlight dates and paid-order state change only through the database functions and triggers of the boost migration (confirm_boost_payment, apply_boost_credits, request/register_boost_refund); app and server code never write those columns directly, so payment alone can never publish or highlight a group.
- Decide "highlighted now" through src/lib/highlight (approved and editorial, or paid date in the future); the stored is_featured flag goes stale when a paid period ends.
- Database rules are tested in db-tests against a throwaway local Postgres built from the migrations, never against the live database, which preview and the published site share.

- Public channel-card queries use explicit projections from src/lib/public-channel-fields; do not serialize owner identifiers, submission emails, moderation notes or invitation links in catalog lists. This is data minimization, not a replacement for database authorization.

- Keep GitHub Actions validation read-only and isolated: never pass production secrets or deploy from validation jobs. Apply all migrations in the disposable database tests and fail on migration errors; HTTP tests require an isolated running app.

- Render database-provided category icon names with the explicit shared category icon resolver (src/lib/category-icons.ts). Never namespace-import lucide-react in a public component; extend the allowlist and tests when introducing new category icons.

- Keep the ranking list complete in HTML (up to PUBLIC_RANKING_LIMIT); do not virtualize or hide SEO links. Keep card image space reserved; only one non-adult image among the first two cards of a non-adult category opts into eager/high-priority loading (prefer the first card, falling back to the second if the first lacks an image); all other cards remain lazy.

- Use channels.content_updated_at exclusively for channel sitemap lastmod; do not backfill unknown historical dates from updated_at. Engagement counters and highlight changes must not update it. Keep sitemap pagination on immutable IDs and fail on database errors.

- The homepage snapshot RPC is read-only and SECURITY INVOKER with explicit public fields; seed the existing query keys from the snapshot and fall back only when the additive RPC is absent. Do not cache HTML or shared channel data without explicit approval. Benchmark uncached requests before and after migration.

- Channel detail uses one nested public read; only the approved detail row includes its invitation URL. Embed up to six approved related cards from the same category, excluding the current slug. Preserve the existing channel query key and engagement mutations. Do not turn a missing or empty related list into a 404.

- Generic thematic landings with no normalized terms request only the first 60 approved audience/type-filtered cards and exact total. Specific topics scan the full filtered catalogue in pages up to 1000 with exact count on the first read and actual-row offsets; preserve JS relevance, ranking, limits and failure behavior. Never substitute generic entries for empty topics.

- Category query hydration stores only card fields actually used there; attach the shared category label when rendering rather than repeating it per serialized channel. Preconnect only to managed public cover storage when the existing non-adult priority-image policy selects it; never speculatively connect to arbitrary external image hosts.
