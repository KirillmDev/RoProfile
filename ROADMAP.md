# RoProfile roadmap — Quality & Expansion
Agreed 2026-12-03. Working title: RoProfile 3.0 (planning milestone, not a released version).
Read with [AGENTS.md](AGENTS.md). This is the implementation order, not a claim that work has been completed. Keep checkboxes and evidence current across chats. New ideas go into the backlog unless they fix an urgent regression. Do not ship all phases in a single production change.

## Phase 1 — Full Website Audit (remaining live verification)
- [ ] Verify production deployment of API Playground 2.0, Currency System and public Changelog; confirm real FX responses, not only mocks.
- [ ] Inventory all public routes from sitemap, catalog, actual docs pages and shared navigation; include status subdomain, legacy redirects, API routes, Discord integration and authenticated Workspace.
- [ ] Record baseline screenshots and issues by URL, viewport, severity, steps, expected/actual result, and fix/test evidence in AUDIT.md. Mark blocked or untested scenarios explicitly.
- [ ] Check homepage, header/footer, mobile menus, preferences, catalog, all Explorer types and their links, six calculators, Playground, Studio tools, Trading Hub tools, Workspace (guest and authorized test account where available), Discord/commands, statistics, release history, terms/privacy, 404 and status.
- [ ] Exercise normal, loading, empty, invalid ID, unavailable/partial data, rate limit, timeout, recovery, and offline states where applicable. Check broken links/icons, thumbnail fallback, overflow, overlapping controls, focus, form errors, copy/export, graph interaction and mobile touch.
- [ ] Check 360, 390, 768, 1440px widths, light/dark/system themes, EN/UK/RU, motion enabled/disabled, keyboard navigation, reduced motion and text scaling. Use actual browser checks where available; static checks are not visual verification.
- [ ] Fix critical functionality/security/data correctness issues first, then usability issues. Retest affected routes and neighboring features. Keep an explicit list of unverified items.

## Phase 2 — Design System 3.0 (visual review remains)
- [x] Inventory shared tokens/components and inconsistent page-specific styles. Preserve existing brand and navigation; avoid gratuitous redesign.
- [ ] Standardize typography, spacing, card alignment, buttons, inputs, tabs, icons, dialogs, responsive grids, empty/error/loading/skeleton states and charts.
- [ ] Eliminate unused space, uneven rows, horizontal scrolling, clipped labels, awkward breakpoints, inconsistent link affordances and redundant metrics.
- [ ] Reuse docs/assets/icons; add matching accessible icons only where useful. Use shared theme and motion preferences, no forced animation.
- [ ] Roll out page groups incrementally, verify representative screenshots and browser interactions before moving to the next group.

## Phase 3 — Navigation & Personalization
- [x] Global Command Palette (Ctrl/Cmd+K, accessible mobile search trigger), using the existing tool catalog as source of truth.
- [x] Universal History for intentional Explorer visits, local only by default, bounded retention, clear/delete controls; no private query data or automatic server logging.
- [x] Favorite Tools: pin/unpin/reorder, local storage, accessible controls, homepage and catalog integration.
- [ ] Integrate all preferences without breaking older stored settings.

## Phase 4 — Infrastructure & Performance
- [ ] Establish baseline of latency, error rates, request counts, cache hit rates and Cloudflare/Supabase quota usage.
- [x] Test 10/25/50 virtual clients against mocks or a controlled staging environment; distinguish simulated results from real production users. No unsolicited third-party load tests.
- [ ] Check admission control, bounded concurrency, cache TTL/stale behavior, deduplication, deadlines, retry/backoff, and RoTunnel behavior only within approved provider and upstream rate-limit rules.
- [ ] Separate main API and status test/deployment triggers; verify all backend dependency paths and production target names. Test bundled browser scripts and public endpoints.
- [x] Add low-cost cached footer status indicator, with clear unknown/stale state, no per-visitor upstream probes.
- [ ] Assess safe independent monitoring for bot, OAuth, Supabase and provider; no exposure of private credentials, no synthetic uptime, no expensive recurring reads.
- [ ] Improve mobile performance, accessibility and failure recovery; document rollback procedure.

## Phase 5 — Professional Tools (UGC live verification remains)
- [x] Experience Comparison: up to four experiences, typed IDs, comparable real metrics, missing data explicitly unknown; reuse cached Explorer data.
- [ ] UGC Discovery: verify permitted public endpoints, coverage and limitations first; filters, creator links, availability, resale and sale locations only when supported.
- [x] Standalone API documentation: supported endpoints, schemas, errors, limits, cache semantics, examples, Playground integration and status links; no arbitrary URL proxy.
- [ ] Incremental improvements to Explorer, Trading Hub, Developer Workspace and Studio based on audit findings. Do not duplicate working tools.

## Phase 6 — RoProfile App
- [x] PWA manifest, icons, install UX and versioned service worker. Native installation still needs device verification.
- [x] Offline support for explicitly local calculators and Studio utilities; label stale FX; never cache authenticated/private responses or claim remote APIs work offline.
- [ ] Optional account settings sync; minimize database reads/writes, check RLS, data retention, logout and guest compatibility before enabling.

## Current focus: Phase 7 — SEO & public release
- [ ] Check canonical URLs, redirects, crawlable content, robots, sitemap, status subdomain, social metadata, structured data and Search Console findings. No indexing guarantees.
- [ ] Validate public Changelog against CHANGELOG.md and update developer documentation.
- [ ] Prepare accurate screenshots, DevForum/Discord release notes and demonstration materials.
- [ ] Final regression and production smoke checks; document known limitations.

## Definition of done (every phase / release)
- Changes scoped to the current phase; no unrelated rewrites.
- Tests cover meaningful new behaviors and regressions, with accessibility and localization checks where applicable.
- Review changed files; CI succeeds for the actual PR head; merge when authorized; inspect GitHub Pages and relevant Worker deployment results, verify live routes and report anything not confirmed.
- Update CHANGELOG.md and regenerate public history for user-facing releases. Update sitemap/catalog when new routes are added.
- Update this roadmap with checked items only when evidence supports completion; include PR/commit/test/production links and remaining blockers. Never confuse a branch commit with production deployment.
- Keep original functionality, privacy, exact calculations, existing authentication and storage intact. Avoid new paid services or broad infrastructure changes without agreement.

## Progress
- Roadmap created 2026-12-03.
- Phase 1A: static audit of 29 sitemap pages, shared asset versions synchronized, homepage statistics and settings/navigation polish, Playground comparison/storage fixes. Findings and remaining checks are recorded in [AUDIT.md](AUDIT.md). Full browser audit remains open.
- Previous release merged in PR #11; Validate, Worker deploy and IndexNow succeeded. Live endpoint/FX verification remains blocked through the available web access; do not mark the first audit item complete.

- Phase 1B: homepage/catalog/calculator polish, dynamic localization, FX retry, statistics missing-data semantics, static link/icon regression coverage and isolated browser audit workflow. See AUDIT.md. Browser CI and deployment results must be checked separately; live FX remains unverified. Next scoped pass: Phase 1C (Explorer and Trading Hub).

- Phase 1C: Explorer and Trading Hub polish, verified resource links, thumbnail fallback/cache, obsolete request handling and market-history correctness. Regression tests added; check CI and deployment separately. Next scoped pass: Phase 1D (Workspace, Playground and Studio).

- Phase 1D: local editor correctness, Workspace guest recovery and metadata checks, Playground HTTP error handling, responsive and localization improvements. Added mocked browser regression coverage. Phase 1C GitHub Pages deployment confirmed (47125355166). Next scoped pass: finish remaining audit verification and begin Phase 2 shared design system. Do not mark the full audit complete before live/authenticated checks are verified or explicitly documented as blocked.

- Phase 2A: shared Design System 3.0 foundation across 29 sitemap pages; aligned controls, typography, radius, spacing, theme contrast, density and focus. Browser regression cases added; verify PR CI and Pages deployment separately. Next: Phase 2B page composition, cards, graph and empty/loading states. Phase 1D Pages deployment succeeded (47127567104). Outstanding production API and authenticated Workspace checks remain documented in AUDIT.md.

- Phase 2B / 3: balanced homepage layout, chart panels and empty states; added global search (Ctrl/Cmd+K), favorites with ordering/home shortcuts and local typed Explorer history. Phase 2A deployment confirmed (47129629586). Verify new PR and Pages deployment before advancing. Next: Phase 4 infrastructure/performance, then professional tools, PWA and final SEO. Outstanding real-service verification remains in AUDIT.md.

- Phase 4: cached footer status, stricter cache validation, cooldown protection, separated deployment/test triggers and mock 10/25/50 client cases. Previous release Pages confirmed (47132700035). Real telemetry/quota baseline and independent monitoring remain open. Next Phase 5 professional tools, with live API verification where possible.

- Phase 5A: Experience Comparison and public API documentation, catalog/navigation integration and SEO. Phase 4 merged and Pages/main API deployment succeeded; status Worker uploaded but live smoke check returned 403 (47135621744). Remaining Phase 5: verify permitted UGC discovery capabilities; do not invent market data or bypass provider restrictions. PWA and final SEO follow.

- Phase 5A Pages/Validate/Website Audit/IndexNow succeeded (47138312968, 47138313462, 47138313571, 47138313514). Phase 5B official Marketplace API documentation confirmed, live endpoint unavailable through current access; leave implementation open. Phase 6 offline package and manifest implemented in feat/pwa-phase-6; check PR tests and deployment. Account settings sync remains separate. Next Phase 7 SEO and final verification, with remaining UGC work explicitly open.

- Phase 6 PR #21 merged (197e5ed010b7277c9710a6d59f93c7eb9170f494); PR and push validation passed, including Chromium offline tests. IndexNow 47141149867 verified 35 live files and accepted 31 URLs. Phase 7 SEO source review covered 31 sitemap pages; metadata regression test and entry-page sitemap dates added on feat/seo-release-phase-7. Await PR checks, then continue remaining live verification and release preparation. UGC Discovery and optional account sync remain open.

- Production smoke PR #24 merged at 9018590194feb92c719eb9998a39819a22ba002c. PR validation runs 47145283139 and 47145282839 passed. Production Smoke Audit run 47145283041, observed 2026-12-03T16:00:20.238Z: all 11 checks passed. Website 174 ms, localized changelog 69 ms, health 109 ms, FX 286 ms (19/19 foreign currencies, UAH present, stale=false), public profile 1232 ms, experience 1909 ms, Playground invalid input 400 as expected in 41 ms, public stats 37 ms, status HTML 220 ms, summary 198 ms (operational), snapshot 93 ms. All other responses HTTP 200. These are single observations, not uptime or throughput measurements. Previous status 403 did not recur. Authenticated Workspace/OAuth, Discord interactions, quotas, real comparison UI and broader coverage remain open.
- Marketplace capability research resumed in audit/ugc-marketplace-discovery; fixed public read-only probes added, results pending. No production UGC feature shipped yet.

- Marketplace PR #25 merged at efbb6887edfbea26204021cf4b757837b2d90c51. Capability run 47145859874 returned HTTP 400 for accessories and HTTP 429 for price/sort; creator probe was skipped. Official documentation lists v1 filters and experimental v2, but live schema remains unverified. No retries or bypass; no production search feature. Cloud preference groundwork started in feat/preferences-sync-foundation: strict allowlisted snapshot and conflict contract, static regression tests, read-only Supabase schema inventory and security plan in PREFERENCES_SYNC.md. No database writes, no sync UI, no authentication changes. Verify PR checks; then implement only with security gates satisfied.

- Preferences foundation PR #26 merged at c2f2d8da405e5010e16e85a0bf0fc8fe96e95729; Validate RoProfile 47146956962 and Validate Website Audit 47146956987 passed. Storage candidate in feat/preferences-sync-storage: reviewed existing Workspace owner policies read-only, added separate schema preview with exact snapshot validation, owner-only RLS, column grants and server-controlled revision. Added isolated PostgreSQL 17 authorization tests with synthetic identities and client allowlist parity. No production database writes, no UI or synchronization enabled. Verify actual CI before merging; actual Supabase/PostgREST and session tests remain required. Supabase changelog request was inaccessible; current RLS guide was reviewed. Next: explicit sync adapter/UI and security verification, then production rollout only when ready.

## Workspace overhaul — resource management and navigation
- Cloud Preferences PR #28 merged e505f915313a75c5feffccadcc84708c45a5055b. PR checks 47152362236/47152362256/47152362410 passed; push checks 47154139038/47154139109/47154139000 passed; IndexNow logs confirmed 38 files match e505f915313a and HTTP 200 for 31 URLs. Database migrations 20261203163112 and 20261203163241 verified with rolled-back SQL role tests; real OAuth still unverified.
- Current branch feat/workspace-resource-experience: localized resource sorting, grid/list, visible-only refresh/export, rate-limit stop, serialized deduplicated requests, safe export, legacy guest bookmarks retained, five-mode navigation, overview shortcuts and separate settings with cloud preferences. No Worker or database changes. Includes responsive Chromium and pure regression tests. Verify exact head before merging and publication.
- Remaining overhaul: analytics reliability and clear coverage/freshness; collection workflows and full localization; calculator widgets, keyboard and mobile refinement, signed-in recovery and real OAuth verification. Keep existing quotas, optional login and no paid infrastructure. Review each tested package before release.

## Workspace overhaul — collections and analytics quality
- PR #29 merged 63f3b68f3eafc4159a980075098f3c4770a222d3; PR validation 47156397539/47156397470 successful; push 47156859756/47156859596/47156859620 successful. IndexNow verified 37 published files at 63f3b68f3eaf and HTTP 200 for 31 URLs.
- Current branch feat/workspace-collections-analytics adds collection search, unassigned filter, explicit bulk move scoped to captured visible row IDs and authenticated owner, favorite preservation on guest import, and cloud connection retry/sign-out recovery. Analytics uses aligned UTC/sample windows, observed-period coverage, null-aware normalized observations, weighted daily statistics, unique Universe ID totals, and stale metadata indicators. Guards delayed responses across account changes. No database migration, Worker change, increased quotas or new external dependency. Added pure tests and mocked signed-in Chromium recovery/bulk move scenarios; actual OAuth sessions remain unverified. Check exact-head CI before publishing.
- Next: calculator widget customization, full Workspace localization and final desktop/mobile audit; continue checking analytics interaction with real accounts where authorized. Keep guest workflows intact.

## Workspace overhaul — widget customization and localization
- PR #30 merged 7ec37598614e6754a978f8d0b7499706b90a72d0; exact-head checks 47158031106/47158031157 passed. Push checks 47159052141/47159049797/47159049848 passed. IndexNow verified 40 published files match 7ec37598614e and HTTP 200 for 31 URLs.
- Current branch feat/workspace-widgets-polish: local widget schema migration, custom labels, duplication, individual/global collapse retaining results, input reset, searchable picker, Earnings/Sales missing-kind starter packs, eight-widget cap, mobile-friendly controls. Extended Workspace EN/UK/RU static and dynamic label translations without translating resource names or custom titles. Added pure and Chromium regression tests. No Worker/DB changes. Browser checks pending; real OAuth remains unverified. Not a claim of exhaustive translation coverage; final audit should address remaining composed messages and About content, actual analytics interaction and mobile/light/dark checks. Verify exact head and live publication before claiming release.

## Workspace overhaul — responsive and analytics polish
- PR #31 merged fd832c66b42ecc7df59c15a37d447480ac9cb398; exact-head checks 47159878522/47159878551 passed. Push checks 47161889781/47161889680/47161889683 passed. IndexNow verified 37 published files match fd832c66b42e and HTTP 200 for 31 URLs.
- Current branch feat/workspace-final-polish extends translations of analytics, tracking, empty states and collection dialogs, local date formatting, mobile controls, keyboard focus, and overflow handling. Added mock-auth Chromium coverage for automatic analytics, coverage, comparison, activity, goals and all five workspace modes at 360/390/768/1440px. No DB/Worker changes. Verify exact-head checks and public deployment. Real Roblox OAuth, exhaustive localization and live user analytics are not verified.

## SEO 2.0 — implementation checkpoint (2026-12-04)
- [x] Competitor review, priority tools, calculators, Explorer, Studio, Trading Hub, DevEx 2.0, homepage and catalog implemented in source. See HANDOFF.md for exact commits.
- [x] Generate and validate all 174 localized pages locally, with zero missing exact-string translations. Verify the calculator and Studio offline pack in Chromium.
- [x] Verify audit PR #46 and release PR #47. Pages run 47348953985 published the release. IndexNow run 47348955302 matched 114 live files and submitted 111 URLs with HTTP 200. Confirmed canonical and reciprocal hreflang on all 174 live URLs and four existing legacy redirects.

## DevEx and FX rate history
- [x] Implement the first chart with bounded historical FX, fixed-rate DevEx estimates and a calculator handoff.
- [x] Add a source-verified DevEx rate timeline with example USD values for the entered amount.
- [x] Verified PR #49, production Pages and Worker, all three localized pages, and 30 live USD/UAH observations. IndexNow accepted 177 URLs.

## Visual Roblox UI editing
- [x] Implement a separate visual editor with draggable and resizable layers, properties and LocalScript export. Add text size to UI Preview.
- [x] Verified the three live localized editor pages and offline pack after PR #51.

## UI Editor 2.0 acceptance

Creator Store anonymous search, verified texture IDs and PNG thumbnails were exercised against Roblox from the development branch. See [the progress log](UI_EDITOR_2_PROGRESS.md) for browser checks and open acceptance items. Native matching, original texture preview and release approval remain pending.

## Professional Editor Workspace review

The development branch has the dock, local editor settings and Chromium hierarchy regression coverage. See [editor progress](UI_EDITOR_2_PROGRESS.md) for the tested matrix and the remaining native and visual acceptance.

## Roblox object architecture review

The editor uses named first-class GUI component instances and validates hierarchy and persistence through targeted browser and static coverage. [Progress and remaining native acceptance](UI_EDITOR_2_PROGRESS.md).

## UI Editor Public Beta

Use the Public Beta to collect reproducible reports on Roblox Studio parity, original texture display, and editor workflow improvements. Native acceptance and the remaining browser approximation work are tracked in [UI Editor progress](UI_EDITOR_2_PROGRESS.md).

## UI Editor PR 63 candidate

The [Master Checklist](UI_EDITOR_MASTER_CHECKLIST.md) tracks the Inspector, workspace windows, Explorer, Canvas guides and Roblox GUI capability review. Native Studio validation and public release remain separate milestones.
