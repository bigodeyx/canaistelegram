# Homepage latency follow-up

24 December 2026: Google PageSpeed reported 1.7 s field TTFB and 2.6 s field LCP
(rolling 28 days), while the mobile lab test measured 940 ms document server
response and flagged potential document-latency savings of 840 ms. This is
evidence of latency, not proof that individual database calls account for it.

The home loader previously awaited five concurrent PostgREST calls. The additive
RPC returns the same four catalog sections and counts in one round trip. It
uses SECURITY INVOKER, filters approved/non-adult public cards, includes the
same approved counter totals, projects no private fields, and uses no shared
data or HTML cache. Exact ordering of previously tied results gains an ID
tie-breaker. Menu categories fetch only on opening if not fresh in query cache.

Rollout: CI on a disposable database and local HTTP fixture; compare output,
request counts and latency (at least 20 direct loads, report median and p75).
Apply additive 0005 only after approval and confirmed backup; code falls back
when RPC is missing. Publish only after production database read-only validation
and preview verification. Do not enable HTML/CDN caching in this change.
After publish, compare direct home opens and Google field metrics separately.
Rollback code independently; the unused additive function has no write paths.
