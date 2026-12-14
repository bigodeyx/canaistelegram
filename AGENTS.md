# Project conventions

- Use WiinPay v2 /payment/create (api_key in JSON, value in reais) and /payment/list/{paymentId} (Bearer authentication), not the legacy transaction API; normalize statuses and retain legacy secret names and the webhook URL to preserve configured callbacks.

- Keep thematic landing content in the shared landing catalogue and render it through the dynamic public route, so each topic has one canonical page.
- Apply landing relevance and audience filters through the pure landing-selection module; never fill a thematic list with unrelated entries or relax its audience filters to hide an empty result.
- Keep canonical URLs on leaf routes using the user-requested public origin; page titles belong in the route's meta array. Canonicals, Open Graph URLs, structured data and sitemap/robots URLs must agree with that primary domain to avoid redirecting canonical targets.
- Keep the blog listing in its index leaf route, not an article parent, so article heads do not inherit a second canonical URL or the listing page content.
- Keep admin channel editing in its dedicated dialog, updating only editable content through the authenticated client and existing RLS; preserve slugs, ownership, moderation status and paid promotion fields to avoid changing unrelated state.
- Derive homepage directory counters through the pure directory-stats module; distinguish measured approved-row counts from explicitly labeled member and access estimates so estimates are not presented as measurements.- Keep the agent (MCP) server in src/lib/mcp with OAuth-verified, caller-scoped database access; never use admin keys there so existing RLS stays the authority.

- Public listing routes prefetch their queries in the route loader (queryOptions + prefetchQuery) with the router SSR-query integration, so pages render complete and do not shift layout.
- Declare web fonts in the bundled stylesheet with font-display optional, not a blocking external stylesheet, so delayed fonts do not move already-painted content.
- Fetch homepage counts through the security-invoker aggregate RPC and select only card fields for its lists, reducing requests and payloads without changing selection or RLS.
