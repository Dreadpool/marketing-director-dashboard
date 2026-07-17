# SLE Hiring Ads Weekly Snapshot

## Purpose

Send Salt Lake Express's weekly driver-hiring ad report from the dashboard's canonical, tested runner. The report compares Indeed and Google economics, identifies delivery problems, and links to the full report without changing any ad account.

`launchd` is the sole trigger owner. It wakes the wrapper hourly and at login so a sleeping or powered-off Mac can catch up. The TypeScript runner, not `launchd`, decides whether the previous Monday-Sunday report is due: after Monday 9:00 AM in `America/Denver`, once per report period. The duplicate Codex schedule must remain paused or archived after cutover.

## Read first

- Runner and operational behavior: `scripts/hiring-ads-snapshot.ts`
- Collection, classification, and both report renderers: `src/lib/services/hiring-ads-snapshot.ts`
- Characterization tests: `src/lib/services/hiring-ads-snapshot.test.ts`
- Repository environment and data-source rules: `CLAUDE.md`
- Trigger wrapper: `automations/hiring-ads-weekly-snapshot/run.sh`

The TypeScript files own executable details such as recipients, platform queries, market aliases, report periods, MIME construction, publication, Gmail dedupe, and fallback behavior. Do not reproduce those details in a one-off script or replacement email body.

## Run

The scheduled command is:

```bash
/Users/brady/workspace/sle/marketing/marketing-director-dashboard/automations/hiring-ads-weekly-snapshot/run.sh
```

The wrapper loads the repository's `.env.local`, keeps Mountain Time explicit, prevents sleep during the run, and invokes only `scripts/hiring-ads-snapshot.ts` with:

```text
--automation-home /Users/brady/workspace/sle/marketing/marketing-director-dashboard/automations/hiring-ads-weekly-snapshot/runtime
```

For a no-send validation outside the normal window, use `run.sh --dry-run --force --skip-codex-summary`. `--force` bypasses the schedule and state gate, so never use it for a production send. A test email may use `--test-run` only with an explicitly approved test recipient and copied-recipient list.

## Locked report behavior

- A live email starts with KPI cards in this order: Indeed spend, Indeed CPA, Google spend, Google CPA. It does not start with an AI summary, executive summary, or action block. A non-live preview may show a preview notice first.
- Google CPA stays blank until Google has real application attribution. Do not substitute CPC or add a note beside the blank value.
- The market economics table compares spend, clicks, CPC, applications, and CPA for Indeed and Google in separate columns. Google applications and CPA stay blank until attribution exists. Do not use filler such as "Same metrics per channel."
- Do not blend Google and Meta into one metric. The email may carry a short factual Meta status note; detailed Meta diagnostics belong in the full report.
- The weekly Google table uses operational labels such as `Review`, `Delivering`, and `Inactive`, never editorial labels such as `tiny sample`.
- `Needs attention` comes after the economics and weekly Google tables.
- The email body contains deterministic metrics, tables, the data-limit note, and the full-report link. Generated prose may appear only in the full report, never in the email body.

## Locked classification behavior

- Google has no separate Northwestern customer account. Read SLE customer `771-666-9181` and classify its campaigns and ad groups.
- Google `S | Hiring / WA` maps to Omak, WA. Google `S | Hiring / ID` maps to Pocatello, ID.
- Enabled with no spend, impressions, or clicks is not active delivery.
- Always show the three core markets: Omak, WA; St. George, UT; and Pocatello, ID.
- Add another market only when a driver-hiring ad delivered during the report period. An old, paused, or enabled-without-delivery ad does not add a market.
- Omak and Pocatello Meta sales ad sets are ticket-sales ads, not hiring ads, and must stay excluded.

## Output

- Private dedupe state: `/Users/brady/workspace/sle/marketing/marketing-director-dashboard/automations/hiring-ads-weekly-snapshot/runtime/state.json`
- Ephemeral run lock: `/Users/brady/workspace/sle/marketing/marketing-director-dashboard/automations/hiring-ads-weekly-snapshot/runtime/run.lock/`
- Private generated runs: `/Users/brady/workspace/sle/marketing/marketing-director-dashboard/automations/hiring-ads-weekly-snapshot/runtime/runs/<report-period>/`
- Each run can contain `report-data.json`, `full-report.html`, `email.html`, `email.txt`, `email.eml`, and a summary or error file.
- Stable scheduler logs: `/Users/brady/workspace/sle/marketing/marketing-director-dashboard/automations/hiring-ads-weekly-snapshot/runtime/logs/launchd.out.log` and `/Users/brady/workspace/sle/marketing/marketing-director-dashboard/automations/hiring-ads-weekly-snapshot/runtime/logs/launchd.err.log`
- A successful live run publishes the full report, sends the canonical email, and prints JSON containing its status, subject, message ID, and run directory. The recipient list remains owned by the runner constants and must be included when a person reports the result.

## Safety

- All Google, Meta, and Indeed access is read-only. Never create, edit, pause, enable, duplicate, upload, or change campaigns, ad groups, ad sets, ads, creatives, keywords, budgets, or account settings.
- Use the repository's existing local environment and credential paths. Never print, copy, or persist secret values.
- Use only the canonical runner and renderer. Do not hand-build HTML, invent metrics, replace classification logic, or bypass validation.
- Do not stage or commit generated reports, state, logs, or credentials.
- Normal dedupe has two layers: private state and Gmail sent-mail lookup. Preserve both. Never delete or reset state to force a send.
- A dry run must not publish, email, or mark the report period sent. A test run must not update weekly sent state.

## Outcomes

- **Success:** JSON status is `sent`; the subject, report period, message ID, canonical recipients, and run directory are available; the state records that period once.
- **No work:** JSON status is `skipped` with the exact reason and period key, normally because Monday 9:00 AM Mountain Time has not arrived or the period was already sent.
- **Blocked:** Authentication, dependency, source, or publication access prevents completion. Report the exact blocker and any saved run directory. Do not manufacture missing values or send a substitute report.
- **Failed:** The process exits nonzero. If Gmail created a draft, treat the run as unsent and retryable; preserve the draft ID, local files, notification, and error evidence. Never report a draft as success.

## Verify

Before a trigger or runtime cutover:

```bash
npm test -- src/lib/services/hiring-ads-snapshot.test.ts
bash -n automations/hiring-ads-weekly-snapshot/run.sh
```

Then run the no-send validation, confirm all output is under the project-owned `runtime/`, and inspect its JSON and rendered files. Confirm the installed LaunchAgent resolves to this wrapper, writes to `runtime/logs/`, wakes hourly and at login, and leaves the internal `America/Denver` gate in control. Confirm the Codex trigger is paused or archived before allowing a due-period live run.

## State owner

- Project owner and execution home: `/Users/brady/workspace/sle/marketing/marketing-director-dashboard/automations/hiring-ads-weekly-snapshot`.
- Canonical local dedupe state: `runtime/state.json`; Gmail sent mail is the second dedupe source.
- `launchd` owns wake and retry only. `scripts/hiring-ads-snapshot.ts` owns due-time, locking, dedupe, output, publication, recipients, and sending.
- The historical Codex automation diary is evidence only and is not an input.
