# Project conventions

- Keep thematic landing content in the shared landing catalogue and render it through the dynamic public route, so each topic has one canonical page.
- Apply landing relevance and audience filters through the pure landing-selection module; never fill a thematic list with unrelated entries or relax its audience filters to hide an empty result.
- Keep canonical URLs on leaf routes using the configured primary public domain (currently https://canaistelegram.online); page titles belong in the route's meta array. Canonicals, Open Graph URLs, structured data and sitemap/robots URLs must agree with that primary domain to avoid redirecting canonical targets.