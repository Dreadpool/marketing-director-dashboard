# Monthly marketing scorecard

Status: alignment in progress. No implementation or deployment authorized by this document alone.

## Direction from Brady

Make the Marketing Director Dashboard homepage the automated scorecard. Link to it from the EOS meeting agenda; keep one calculation owner. Four measures: new customers, blended acquisition cost, search clicks versus last year, and revenue growth using Jacob's existing logic. Keep model APIs out of the app.

Use actual spend, not Chet's budget timing. Exclude Indeed and charter Google/Meta spend. Include Brady's payroll; Audrey's allocation and other inclusions/exclusions remain undecided. Do not assume a percentage or reuse the historical $15 target without validating the revised cost basis.

## Source inventory checked in code on November 2

- `src/lib/services/bigquery.ts`: existing monthly customer segmentation uses SLE first observed purchasing emails and the canonical first-order source. This does not establish new individual riders.
- `src/lib/services/bigquery-adspend.ts`: QuickBooks GL integration nets debits and credits across five advertising expense accounts. It does not yet implement the requested exclusions or payroll inclusion.
- `src/lib/workflows/executors/fetch-seo-ranking.ts`: Search Console authentication and queries exist; the current top-1,000 query/page report is not an overall monthly clicks total.
- `src/app/api/mmc-report/route.ts`: existing proxy calls Jacob's `/api/report?month=...`; reuse his calculation rather than reimplementing revenue.

- Two existing cost definitions differ: the legacy `/api/dashboard` uses Meta plus Google spend, while Monthly Analytics uses QuickBooks. Do not reuse the legacy endpoint unchanged.
- Monthly Analytics can turn a spend fetch failure into zero plus a warning; the new scorecard must show unavailable/incomplete instead of a misleading $0 CAC. A zero customer denominator must also remain undefined.
- Existing campaign-name classifiers and GSC environment-variable presence checks do not prove correct scope or live access.

Code availability is verified; current source completeness, credentials, and payroll detail have not been verified live for this feature.

## Recommended design, pending alignment

Default to the last completed calendar month, same-month-last-year comparison, and a 12-month trend. Keep the four headline measures visible; reveal definitions and calculation details on demand. The spend drill-down should reconcile accounting total, exclusions, payroll allocations, and included scheduled-service cost without silently losing uncategorized items.

QuickBooks is the accounting base. Ads platforms identify campaign-level purpose and delivery period. Do not subtract platform-period charter spend blindly from differently timed accounting charges or add platform spend on top of its QuickBooks postings. Decide the reconciliation policy after inspecting a real month's records.

Revenue from Jacob is grouped by travel month; acquisition uses booking month. Label those bases rather than implying they describe the same customer cohort. Data completeness must be visible; a recently fetched partial month is not a finalized month.

## First decisions requested

1. Last completed month / YoY / 12-month trend versus month-to-date default.
2. SLE scheduled service first versus SLE and Northwestern from launch.

Next: verify a real month's source records, propose an explicit cost inclusion and allocation table, settle first-purchaser semantics and targets, then specify and build. Preserve the existing monthly measurement rules; any changed scorecard scope should be explicit.
