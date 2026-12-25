# Channel detail round-trip reduction

The previously published category fix achieved 100 mobile Lighthouse performance, but its report had an observed 1,102 ms document response. The remaining sequential query in channel detail is an independent optimization: this change removes one database round trip per uncached channel detail, not a fix for the category's variable TTFB by itself.

The detail query now embeds the category and up to six approved siblings, excluding itself, with the same public fields and ranking. It preserves the existing channel cache key, stale time, engagement updates, route head, error handling and public links. No shared caching, new migration, storage modification or production database writes.

Validation: CI with synthetic PostgREST fixture asserts one read, six ordered links, no related invitation URL, no private fields, empty related list still 200, pending/rejected 404 and database errors 500. Disposable database tests are separate; fixture does not prove PostgREST's behavior on production.

Before publishing: verify preview with a real approved channel, compare SEO metadata and related links, confirm no errors and no extra invitations. After publishing: compare repeated direct-navigation timings and Google mobile Lighthouse samples; compare real-user p75 after sufficient traffic. Revert this commit if preview shows an embedding error or content regression.
