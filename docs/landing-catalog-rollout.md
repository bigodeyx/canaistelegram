# Landing catalogue read budget

- Generic pages with no normalized relevance terms read only the first 60 approved, eligible entries in the existing ordering plus an exact count.
- Specific pages keep the full normalized relevance algorithm and all existing filters; use up to 1,000 rows/read and count only once, advancing by actual response size. Do not silently truncate at the API cap.
- Example with 525 eligible generic fixture entries: 525 rows transferred becomes 60 (89% fewer); two requests become one. With 1,050 eligible specific entries: three requests become two. These are read-budget reductions, not measured production timing.
- No schema, shared caching, content, link, indexing, or tracking changes.
- Before publishing: compare cold SSR HTML, counts and ordered channel links in the production and preview versions (allow for live catalogue changes); compare 20 uncached timings per representative generic/specific route. Exact counts can have a server cost, so benchmark instead of assuming faster field LCP.
- Legacy image compression remains separate: inventory eligible public images and bytes; test WebP variants with preserved aspect ratio and quality; retain original objects and only switch references after explicit approval, with a rollback mapping. No storage or database updates in this change.
