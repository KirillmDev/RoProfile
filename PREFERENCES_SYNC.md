# Optional account preferences sync — implementation contract

## Scope
Only theme, accent, motion, density, language, display currency and ordered favorite tool URLs. No analytics consent, browsing/resource history, private resource IDs, saved requests, account tokens, local notes or other storage keys. Local mode continues without an account. No background polling.

The pure snapshot/validation/reconciliation contract lives in docs/assets/preferences-sync-core.mjs. Unknown or malformed remote data is rejected, not silently applied; local inputs are filtered to known settings and catalog destinations.

## Database and security gate
The actual RoProfile project was inspected read-only on 2026-12-03. Its seven public Workspace tables have RLS enabled. workspace_settings is dedicated to inactivity_days and last_active and is referenced by tracking; do not repurpose it. Use a separate single-row-per-account preference table after reviewing the current Supabase changelog, existing grants and policies. No migration or production writes were performed in this package.
- owner UUID referencing auth.users, delete cascade; authenticated self-only select/insert/update/delete policies using auth.uid(), with update WITH CHECK; revoke anon/public privileges; enable RLS; no security-definer functions or service keys in the client.
- Bounded schema-versioned snapshot with server validation of allowed keys and enums, favorite count and payload length; server-managed revision/timestamp for conditional saves.
- Explicit opt-in, explicit upload/download on conflict; compare revisions before replacement. No automatic upload at login; stale/malformed data does not replace local settings. On logout, no further requests; preserve local device settings unless explicitly reset. Explicit cloud deletion, clarify effect on other devices; no auto-restore of deleted data.
- Verify anonymous and two independent authenticated test accounts, including cross-account reads/writes, malformed payloads, concurrency, deletion, failure/offline, session transitions and guest behavior. Check advisors. Do not modify existing analytics retention or enable sync before verification.
- Current RLS guide: https://supabase.com/docs/guides/database/postgres/row-level-security . Changelog fetch unavailable in this session. Recheck before implementation.

## Release gate
Use current account/session integration, add EN/UK/RU UI, avoid exposing tokens, check sign-out/account switching and offline PWA isolation. Add a private data disclosure to privacy documentation; bump affected asset/cache versions and regenerate translated changelog. Publish only after verified security and browser checks.

## Storage candidate (not deployed)
The review-only schema is `database/previews/account_preferences.sql`. It adds an isolated owner-scoped table, strict JSON validation, catalog/currency allowlists, column-specific grants, server-generated random revision and timestamp. Authenticated clients must condition update and delete on the previously observed revision. The separate `Preference Storage Contract` workflow uses disposable PostgreSQL 17 and two synthetic auth identities; no production connection or data. It tests anonymous denial, row isolation, immutable owner/revision, validation, stale revision, owner deletion and cascading deletion. Passing this suite is not proof of real Supabase/PostgREST session isolation; the deployed schema and real test accounts must still be verified before enabling the UI. No database mutation has occurred. The Supabase changelog Markdown request was inaccessible; current RLS docs and read-only existing policies were reviewed. Recheck changes before migration.
