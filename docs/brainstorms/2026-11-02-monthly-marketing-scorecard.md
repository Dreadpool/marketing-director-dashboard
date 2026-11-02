# Monthly marketing scorecard

Status: alignment in progress. No implementation or deployment authorized by this document alone.

## Direction from Brady

Make the Marketing Director Dashboard homepage the automated scorecard. Link to it from the EOS meeting agenda; keep one calculation owner. Four measures: new customers, blended acquisition cost, search clicks versus last year, and revenue growth using Jacob's existing logic. Keep model APIs out of the app.

Use actual spend, not Chet's budget timing. Exclude Indeed and charter Google/Meta spend. Include allocated employer payroll cost where available: wages, employer taxes, and benefits. Approved scheduled-service marketing shares are effective-dated: Audrey 100% in 2025; Brady Price 100% in 2025 and 2026 before the prospective change. New prospective shares are Audrey 20% and Brady Price 50%. Audrey’s pre-change 2026 share and the prospective start date remain unconfirmed. Do not apply the prospective shares retrospectively. Apply each share to supported employer payroll components. These are marketing-purpose shares, not SLE/Northwestern allocation percentages. Company splits and other inclusions/exclusions remain undecided. Missing employer-cost components must be identified, not guessed. Do not assume a percentage or reuse the historical $15 target without validating the revised cost basis.

## Source inventory checked in code on November 2

- `src/lib/services/bigquery.ts`: existing monthly customer segmentation uses SLE first observed purchasing emails and the canonical first-order source. This does not establish new individual riders.
- `src/lib/services/bigquery-adspend.ts`: QuickBooks GL integration nets debits and credits across five advertising expense accounts. It does not yet implement the requested exclusions or payroll inclusion.
- `src/lib/workflows/executors/fetch-seo-ranking.ts`: Search Console authentication and queries exist; the current top-1,000 query/page report is not an overall monthly clicks total.
- `src/app/api/mmc-report/route.ts`: existing proxy calls Jacob's `/api/report?month=...`; reuse his calculation rather than reimplementing revenue.

- Two existing cost definitions differ: the legacy `/api/dashboard` uses Meta plus Google spend, while Monthly Analytics uses QuickBooks. Do not reuse the legacy endpoint unchanged.
- Monthly Analytics can turn a spend fetch failure into zero plus a warning; the new scorecard must show unavailable/incomplete instead of a misleading $0 CAC. A zero customer denominator must also remain undefined.
- Existing campaign-name classifiers and GSC environment-variable presence checks do not prove correct scope or live access.

Code availability is verified. Accounting date coverage was checked live on November 2; books completeness and payroll detail remain unverified.

### Multi-company verification

- Jacob’s API accepts `company=sle` or `company=nwl`. His All view fetches both and combines current/prior amounts before calculating percentage change. `company=all` is not a valid aggregate API request and currently falls back to SLE. The director proxy must forward an explicit company rather than silently defaulting to SLE.
- Reuse `summary.total_revenue` and its YoY comparison. `sle_revenue` names the direct-sales channel, not the selected company.
- Read-only GL query grouped by legal-entity `company`: `salt_lake_express` has 651,064 journal lines dated 2021-01-01 through 2026-10-31; `nwsbw_llc` has 33,049 dated 2026-02-27 through 2026-10-31. This does not establish closed books. NWL October 2025 cost comparison is unavailable from this table. Missing historical costs must not become zero or silently produce an All YoY result.
- The shared first-order view is SLE-only; company-aware acquisition needs a separate validated query/view using seller plus order identity. Existing SLE consumer semantics must stay intact.
- QuickBooks already records shared-service allocation credits/debits between entities. Apply marketing allocations without adding the same cost again.

Coverage query:

```sql
SELECT company, MIN(txn_date) AS earliest_date, MAX(txn_date) AS latest_date,
       COUNT(*) AS journal_lines
FROM `jovial-root-443516-a7.quickbooks_gl.gl_transactions`
WHERE company IN ('salt_lake_express', 'nwsbw_llc')
GROUP BY company
```

## Agreed display and scope

Default to the last completed calendar month, same-month-last-year comparison, and a 12-month trend. Offer All / SLE / Northwestern controls, following Jacob’s dashboard. Both company views are in scope; do not silently deliver SLE-only figures under All.

Acquisition is new to each company. A previous SLE purchaser can become a new Northwestern purchaser. All sums company-level new-customer relationships; it is not a deduplicated count of people across both companies. All CAC is combined eligible spend divided by combined acquisitions, never the average of company CACs.

## Recommended design, pending remaining definitions
 Keep the four headline measures visible; reveal definitions and calculation details on demand. The spend drill-down should reconcile accounting total, exclusions, payroll allocations, and included scheduled-service cost without silently losing uncategorized items.

QuickBooks GL in BigQuery is the user-approved accounting base, subject to current import-health and classification-detail verification. Memo text alone is not a classification rule. Ads platforms identify campaign-level purpose and delivery period. Do not subtract platform-period charter spend blindly from differently timed accounting charges or add platform spend on top of its QuickBooks postings. Decide the reconciliation policy after inspecting a real month's records.

Revenue from Jacob is grouped by travel month; acquisition uses booking month. Label those bases rather than implying they describe the same customer cohort. Data completeness must be visible; a recently fetched partial month is not a finalized month.

## Remaining decisions

- Remaining scheduled-service cost inclusions, payroll-allocation effective dates, and allocations between companies.
- Accounting/platform period reconciliation and how provisional results are shown.
- Metric targets after agreeing the cost basis.

Next: verify a real month's source records, propose an explicit cost inclusion and allocation table, settle first-purchaser semantics and targets, then specify and build. Preserve the existing monthly measurement rules; any changed scorecard scope should be explicit.


## November 2 accounting health and classification findings

Read-only audit covers legal entities `salt_lake_express` and `nwsbw_llc`. Evidence with exact SQL/results stays in `/Users/brady/Documents/claude-scratch/marketing-scorecard-2026-11-02/qb-health.md` and `qb-classification.md`.

- Latest successful imports: October 31, 00:03 MDT SLE / 00:17 MDT NWL. Since October 1, 8 SLE and 9 NWL successful runs; no logged failures or received-versus-loaded discrepancies. Full-table amount arithmetic and cross-load-date repeated-group checks pass. This establishes recent ingestion consistency, not complete October books or reconciliation to QuickBooks source totals.
- October reviewed advertising accounts have name and transaction number populated on all 65 SLE and 3 NWL journal lines. Historical July–October rows include blank names. The schema has no vendor ID, employee ID, class/department, or unique journal-line ID.
- The loader refreshes roughly 30 days; older late-posted accounting changes need an explicit historical refresh/reconciliation policy. Source totals still need comparison before declaring a closed month final.
- Brady’s marketing-payroll payments are identifiable. Audrey’s named wages and employer-tax expenses are identifiable under sales/payroll accounts. Named benefits were not found; pooled benefits require supporting allocation records. Do not claim full employer cost until all included components are supported.
- Indeed has identifiable vendor entries. Google/Meta ledger descriptions do not identify campaigns. Campaign-purpose exclusions need platform campaign IDs and verified evidence, with an accounting-period reconciliation, not a memo-keyword deduction.
- A prior October 2 expense-review workbook supplies reviewed decisions and transaction evidence, not an automatically reusable current classifier. In particular, do not carry forward historical company allocation percentages, name heuristics, or its cross-company deduplication (the new decision is per-company acquisition).

Proposed rule hierarchy: exact company/account/vendor match for clear costs; approved campaign-ID mapping and reconciled period for mixed ad costs; effective-dated person/company allocation for payroll; transaction-specific reviewed exceptions for ambiguous costs. Memo is evidence only. Keep unresolved spend visible and avoid declaring final CAC while material items or cost components are unresolved.

Corrected November 2: Audrey 100% during 2025; Brady Price 100% during 2025 and 2026 before the prospective change. Audrey 20% / Brady Price 50% applies going forward only. Pending: Audrey’s earlier 2026 percentage and the precise start month for the prospective rates (November 2026 proposed, not approved). Cross-company payroll split and pooled benefits allocation still need evidence or explicit decisions.
