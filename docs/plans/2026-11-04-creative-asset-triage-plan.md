---
status: completed
origin: docs/brainstorms/2026-11-04-creative-asset-triage-requirements.md
---
# Creative Asset Triage

## Ground truth
Live Postgres inspected November 4: 11 public base tables, no views; 12 creative_briefs; zero creative_pipeline_runs and creative_cycle_metrics. Enumerated all public FKs; no triggers/functions. No asset tables exist. Preserve all existing tables. Dashboard currently has no application-wide session gate and production page returns unauthenticated 200. Private asset APIs require authentication before launch. googleapis and Drizzle already installed.

## Implementation units
1. Add independent source and asset tables. Drive file ID is asset PK; default New. Source is origin attribution, not identity. Preserve original source if a file moves outside roots. Only update metadata on import conflict, never status. Persist unavailable indicator separately from the four user statuses. Include revision for optimistic concurrency, including undo.
2. Server-side Drive reader: recursive paginated folder listing, deduplicate ID, validate folders; manually refresh existing imported IDs not found in folder scan to detect moves/deletions. Metadata-only storage. Failure must not erase decisions or mass-mark files unavailable; only a definite 404/trashed original does that. Partial update reports errors and counts; concurrent refresh lock avoids duplicate runs. Authenticated thumbnail proxy; Drive embedded original preview uses browser's Google login, avoiding server video streaming/copying.
3. Protected APIs and gallery at /workflows/creative-assets, based on approved prototype. Source setup dialog, Update button, counts, search and source/brand filters, preview, bulk changes and undo. Fail visibly, retain decisions across refresh. No periodic sync.
4. Rename legacy creative UI to Creative Ideation; keep route and backend intact. Put triage first in workflow navigation, on demand.

## Authentication decision
Brady selected a shared password for the entire dashboard. All metadata, thumbnails, refresh and status routes use the selected gate. Never ship a public media proxy. Credentials remain server-side; no permanent signed thumbnail links in responses. Read-only Google scope for production.

## Validation
Unit tests: paginated nested discovery, duplicate IDs, failures vs definitive missing, metadata refresh does not change decisions, optimistic status/undo conflicts, auth rejection and folder validation. Run full build/tests. Curl protected read/write routes, import actual creator folder, change a real asset then repeat update and verify preserved status; revert test decision. Browser check desktop/mobile, errors, playback/Drive iframe access, counts, bulk and undo. Apply additive schema against live DB only after inspection; no old-table changes. Commit isolated branch; no push or production deployment without shipping direction.

## Review resolutions
Brady chose a shared password for the entire dashboard. Store a scrypt hash and independent session signing secret in environment variables. Protect pages/APIs globally; preserve explicitly public customer interview URLs and existing machine-authenticated cron/interview-agent routes. Same-origin writes, expiring HttpOnly session, persistent login throttling. Dedicated read-only Drive connection remains separate.

Use atomic Neon SQL for bulk optimistic revisions (neon-http callback transactions unsupported). Refresh uses a token-owned expiring lease per source, with bounded run time and honest partial failures. Thumbnails resolve fresh server-side links when loaded; asset discovery remains manual. Shared-drive pagination and incompleteSearch checked. Proxy resolves only imported file IDs and never accepts arbitrary URLs. Plan reviewed for coherence, feasibility and security; findings incorporated.
