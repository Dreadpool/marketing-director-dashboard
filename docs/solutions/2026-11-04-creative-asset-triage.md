# Creative Asset Triage

The primary creative surface is `/workflows/creative-assets`. Add a Drive folder under **Folders**, choose its brand, then click **Update from Drive**. Nested images and videos appear as **New**. Move them to **Rejected**, **Saved**, or **Used** individually or in bulk. Undo checks revisions so it cannot silently overwrite another tab’s decision.

Drive retains the originals. Postgres stores file IDs, metadata and decisions. Renames and moves preserve decisions; copies have new IDs and appear as new assets. Updates also check previously imported IDs outside their original folder. Definite missing/trashed files show unavailable without losing their status. Folder shortcuts are not traversed. Updates are manual and bounded per source; an incomplete update reports its error and can be retried safely.

Thumbnails pass through an authenticated metadata-only lookup and image response. The original preview is embedded from Drive and requires the viewer’s Google account to have access; Open in Drive remains available. The app’s dedicated Google connection has only `drive.readonly`. The shared dashboard password does not grant a viewer Google file permissions.

## Configuration and deployment

Required server secrets: `POSTGRES_URL`, `DASHBOARD_PASSWORD_HASH` (scrypt salt:hex digest), `DASHBOARD_SESSION_SECRET` (independent random secret), and `GOOGLE_DRIVE_CREDENTIALS_JSON` (dedicated authorized_user JSON). Store them as sensitive environment variables. Never expose them through NEXT_PUBLIC variables. Changing the password hash or signing secret invalidates existing sessions; restart the process after changing the Google credentials.

Migration `0005` adds asset sources, assets and persistent login throttling. It was applied to the existing Neon database on November 4 after inspecting live tables, counts and dependencies. No creative briefs were deleted or modified. Existing workflow remains at `/workflows/creative-pipeline`, named Creative Ideation and marked unfinished/on-demand.

The global gate protects dashboard pages and APIs. Public customer interview token links remain public; cron and interview-agent routes retain their configured bearer-token access. Cookie-authenticated writes require a matching Origin header. Asset API clients can use the normal login session and Origin header without screenshots.

Before production release, configure all secrets in the existing Vercel project, deploy the branch, and verify unauthenticated page/API rejection, password login, a thumbnail, original playback, and a manual source update. Production deployment was not performed during this implementation.

## Verification on November 4

- 29 test files / 233 tests passed; changed TypeScript files passed ESLint; production build passed.
- Imported 99 assets from Julia SLE Content. Creator Content and its nested folders returned no media.
- Second import added zero duplicates and preserved a test Saved decision. Restored that asset to New afterward.
- Live stale bulk write returned 409 atomically; cross-origin write returned 403. Private thumbnail returned 200, unauthenticated library returned 401, unauthenticated page redirected to login.
- Original video playback verified in Dia. Live database retained all 12 original creative briefs.
- Independent access, sync and UI reviews completed. Hardened login redirects against control characters and reused the OAuth reader to share token caching across thumbnails.
- Desktop and 390px mobile gallery verified; fixed mobile breadcrumb wrapping. Browser bulk status change and Undo verified; no browser errors reported. Screenshots and logs are in `/Users/brady/Documents/claude-scratch/creative-asset-build-2026-11-04/`.
