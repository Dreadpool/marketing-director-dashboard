# Monthly marketing scorecard

Status: alignment in progress. No implementation or deployment authorized by this document alone.

## Direction from Brady

Make the Marketing Director Dashboard homepage the automated scorecard. Link to it from the EOS meeting agenda; keep one calculation owner. Four measures: new customers, combined SLE + Northwestern acquisition cost, search clicks versus last year, and revenue growth using Jacob's existing logic. Latest interaction and ownership decisions are specified at the end of this document. Keep model APIs out of the app.

Use actual spend, not Chet's budget timing. Exclude Indeed and charter Google/Meta spend. Include allocated employer payroll cost where available: wages, employer taxes, and benefits. Approved scheduled-service marketing shares are effective-dated: Audrey 100% in 2025 and 20% from January 1, 2026 onward. Brady Price 100% throughout 2025 and 2026, then 50% from January 1, 2027 onward. Do not apply Brady’s 2027 share retrospectively. Apply each share to supported employer payroll components. These are marketing-purpose shares, not SLE/Northwestern allocation percentages. No per-company CAC will be calculated; combined costs use both legal entities. Account-based inclusion rules are recorded below. Missing employer-cost components must be identified, not guessed. Do not assume a percentage or reuse the historical $15 target without validating the revised cost basis.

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

- Validate historical coverage and the agreed account-based inclusion rules; no company CAC allocation is needed.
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

Final payroll clarification November 2: Audrey is 100% in 2025, 20% in 2026, and 20% from January 1, 2027 onward. Brady Price is 100% in 2025 and 2026, then 50% from January 1, 2027 onward. Cross-company payroll split and pooled benefits allocation still need evidence or explicit decisions.


## October calculation review prepared November 2

User authorized the actual October reconciliation and confirmed charter/hiring campaigns will retain their purpose: exclude by stable platform/account/campaign ID, not ongoing name heuristics.

Review: `http://localhost:8765/marketing-scorecard-2026-11-02/october/october-review.html`. Source queries/results and calculation JSON are in the same private scratch directory. No production or campaign changes.

- New-to-company purchasing emails in Mountain October: SLE 4,196, NWL 715, All 4,911. Generalized SLE query matches the canonical view at its Eastern-date convention (4,201); the five-customer difference is the timezone boundary, not inconsistent eligibility.
- Campaign totals independently tie out: SLE Google $10,278.88, NWL Google $1,207.87, SLE Meta $9,787.70, NWL Meta $897.70. Only nonzero excluded campaign is Google SLE `20262014347` Charters - P-Max, $967.11, verified destination. Scheduled-service media totals $21,205.04. Zero-spend unverified historical campaign candidates remain candidates rather than durable rules.
- Native Meta SLE calendar is America/Los_Angeles; NWL Meta is US/Mountain and Google accounts are America/Denver. This review uses native-account-month totals, explicitly disclosed; a strict unified Mountain boundary would need rebucketing.
- Reviewed GL net $28,920.09. Remove $19,266.04 Google/Meta GL charges, $487.04 prior-reviewed exclusions, and $805.07 pending vendors; add $5,336.64 identifiable allocated payroll. This yields $13,698.58 known nonmedia/payroll cost.
- Accepted source basis (November 2): use scheduled-service Google/Meta platform delivery plus included QuickBooks nonmedia costs and allocated payroll, removing the corresponding GL platform charges to prevent double counting. October platform delivery is $21,205.04; proposed total $34,903.62 / 4,911 = $7.11. Source selection is agreed; the CAC remains provisional. The platform-versus-booked difference is $2,906.11, with cause not yet reconciled.
- Three held costs: SLE Love at First Bite $46.64; NWL Speedy CPS $258.43; NWL Utah Tech University $500. Including all would raise proposed cost to $35,708.69 and CAC to $7.27, before unidentified employer costs/later postings.
- Indeed $1,627.70 is already outside the base in hiring account65015; no second subtraction. Known payroll is Brady $4,166.67 at100%, Audrey $1,169.97 at20% of named wages/employer taxes. Employee-specific benefits and Brady employer taxes remain unidentified.
- No October shared-cost allocation journals in the reviewed accounts; do not present posted-entity cost as final brand CAC. All-company proposal can be reviewed while the brand split is unresolved. October books closure also remains unconfirmed.

The localhost page is a cost-rule alignment review, not the scorecard prototype. Brady does not recognize the ambiguous vendor costs and should not be asked to classify them from vendor names alone. Obtain source receipts, purchaser/requester and available approval/coding history. These entries were flagged because they appear in the reviewed advertising accounts, not because their purpose was proven nonmarketing. Keep unresolved costs visible; do not block a provisional prototype on perfect classification. Brand allocation remains unresolved.

### Ramp access research — November 2

Official documentation confirms that Manager visibility follows direct/indirect reporting relationships, not department labels or accounting categories. View-Only Admin provides broad company-wide read access. Ramp Plus supports a custom role with expense-view permissions, which is preferable when narrower access is needed. No category-only visibility permission was established by this documentation review. Brady's live role and company plan were not inspected or changed.

- Roles: https://support.ramp.com/user-roles-overview
- Expense permissions/custom roles: https://support.ramp.com/customizing-roles-and-permissions/
- Audit log: https://support.ramp.com/ramp-audit-log/ — Plus, Administrators/Owners; recorded events identify an actor, but not every action is tracked. This does not establish who posted or coded any of the specific QuickBooks rows.

Recommendation, not a newly approved cost rule: keep excluding verified charter/hiring campaigns by ID; October charter delivery is $967.11 (4.36% of all platform delivery) and requires no ambiguous vendor classification. Review shared nonmedia costs separately rather than expanding a scheduled-service CAC numerator to all charter marketing.


### Account-based scope clarification — November 2

Brady confirmed that the $500 Utah Tech University entry is a scheduled-service partnership and belongs in included marketing costs. This supersedes its pending status above; only Love at First Bite $46.64 and Speedy CPS $258.43 remain unidentified under that earlier vendor-review approach. No underlying QuickBooks coding was changed.

Brady wants sustainable account-based inclusion rather than monthly purchase-by-purchase classification. He is considering accepting mixed charter overhead until a dedicated charter advertising account is introduced. This is direction for simplification, not approval to include hiring, double-count platform charges, or change the chart of accounts.

Live warehouse inspection of both legal entities (`company` = `salt_lake_express` / `nwsbw_llc`) found posted advertising accounts 65010 Advertising, 65011 Brand Advertising, 65012 Targeted Advertising, 65013 Promotional Advertising, 65015 Hiring Expenses and 65017 Sales Collateral. Related SLE accounts include 61216 Marketing Payroll and 66745 Promotional Travel. This inventory covers accounts with journal activity in the imported history, not unused/hidden chart-of-accounts options. The imported schema contains account number/name, payee/name, memo, transaction identifiers, amounts, source file and load timestamp; it has no class, department, purchaser or approver fields.

Ramp's official accounting overview confirms that integrated GL categories come from the accounting provider and can be hidden in Ramp; memos sync separately. https://support.ramp.com/overview-of-ramp-accounting

Accepted after Brady’s “sounds good”: include the five non-hiring advertising accounts by default, net of credits; replace Google/Meta ledger charges with eligible campaign delivery; retain agreed payroll allocations and existing explicit nonmarketing exclusions. Accept unidentified shared overhead without a recurring vendor approval queue. A future charter subaccount can make nonmedia separation automatic. Promotional Travel is a separate scope decision, not silently included.


## Agreed ownership and interaction — latest November 2 decisions

The meeting application is named **EOS Marketing Workspace**. Its home page will expose **Refresh scorecard**. Refresh is manual only: no scorecard cron, scheduled refresh, or automatic refresh on page load. Opening the page displays the last successful saved result and its update time. Existing source-data ingestion pipelines continue independently; pressing Refresh cannot make an upstream QuickBooks import newer than it is.

Marketing Director Dashboard owns one server-side scorecard calculation and persistence service. EOS Marketing Workspace invokes that service through its authenticated backend; source credentials and financial rules stay in the dashboard. Keep the detailed scorecard and drilldowns in the dashboard, linked from EOS. No duplicate calculation code or model API calls.

**CAC is combined SLE + Northwestern only.** Sum included costs across both legal entities (respecting booked credits and allocations) and divide by the sum of new-to-company purchasing relationships. Do not implement individual-company CAC or require a new cross-company cost allocation rule. Brady expects QB already handles entity allocations; combined reporting avoids making an unsupported company CAC assumption. Company-specific acquisition, revenue and search views can remain where useful, but CAC must not silently change scope with a company filter.

- Dashboard: company-aware first-purchaser counts, included Google/Meta campaign delivery, QuickBooks nonmedia net cost without duplicate platform charges, agreed effective-dated payroll shares, combined CAC, whole-property Search Console clicks, YoY comparisons and trends. Consume Jacob's revenue calculations. Persist source freshness/coverage alongside results; a failed refresh preserves the last successful result and shows the failure rather than returning zeros.
- EOS Marketing Workspace: calendar embed, agendas, Rocks, issues, to-dos, decisions and meeting history; home-page refresh control and scorecard link. No financial formulas.
- External systems: existing TDS/QuickBooks warehouse ingestion and Jacob's report production. Google Calendar owns recurring responsibility/meeting schedules. No new external scorecard automation.

Place relevant source links inline with each measure, especially separate SLE and Northwestern Search Console performance links for page-level investigation. Link the selected reporting period and Pages view when supported and verified. Use the same verified property as the metric's API query; do not infer a domain property from a URL-prefix property. Individual company paid-media performance remains in the ad-platform reviews.

Account-based inclusion and manual refresh are approved directions. QuickBooks/Ramp account restructuring is not a build dependency. The $500 Utah Tech partnership is included. Shared nonmedia overhead is accepted within the agreed included accounts without a monthly vendor approval queue. Historical comparisons still need honest coverage handling, including missing Northwestern 2025 costs.
