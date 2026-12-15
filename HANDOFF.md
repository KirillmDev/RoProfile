# RoProfile — continuation handoff

Updated 2026-12-05. Read AGENTS.md, ROADMAP.md, AUDIT.md and this file before editing. GitHub is the source of truth; recheck current main, open PRs and latest workflow results rather than assuming this snapshot is current.

Latest UI Editor work and pending acceptance are documented in [UI_EDITOR_2_PROGRESS.md](UI_EDITOR_2_PROGRESS.md). Continue the development branch; the release remains unpublished. The current Studio model and checklist are in `scripts/fixtures/`.

The Public Beta release integrates UI Editor 2.0 at /studio/ui-editor/. Review UI_EDITOR_2_PROGRESS.md and the two targeted Chromium suites for remaining native behavior and editor regression coverage. Verify Pages, Worker and IndexNow from their corresponding Actions runs.

## Editor initialization and activity — 2026-12-11

The editor initialization gate covers workspace controls while preserving the static guide. Public activity collects consented batches in the TrafficGuard SQLite Durable Object. The dashboard shows UTC-hour windows, up to 30 days of chart history, and lifetime aggregates. Export counting starts when the browser download is requested after successful generation.


## Asset insertion and inspector fixes — 2026-12-08

Branch `hotfix/editor-image-toolkit-properties` uses Roblox decal IDs when search metadata lacks a texture ID. The optional Worker detail lookup expires negative entries early and treats invalid upstream responses as errors. Toolkit controls stay visible across selections, and Properties scope and popup bounds follow the selected class and panel. Chromium passed the Creator Store drop, Luau/RBXMX round-trip, property filtering and panel resizing checks. Native Roblox Studio verification remains pending.

## Toolbox cards and scrolling — 2026-12-07

The corrective hotfix is based on `3327fe9`. Toolbox uses the library grid and image drag helper. Toolbox results and actions share a native scroll surface, and Assets Library appends subsequent cards without rebuilding the scrolled grid. The same Worker route checks public decal details when a drop lacks a texture ID. Chromium smoke used real search results and a real Roblox detail response; hardware touchpad input requires a physical device.

## UI Editor Toolbox UX hotfix — 2026-12-07

- Branch: `hotfix/ui-editor-toolbox-ux`, based on `557de04`. Publication follows the standard GitHub checks.
- Creator Store drag and image insertion use a verified texture ID. Listings without one retain the thumbnail and listing actions. Creator links use the explicit Roblox user or group identity.
- Targeted Chromium smoke with mocked Creator Store results passed for drop and exported texture ID, context actions, clickable authors, text-field context menus and wheel chaining. The focused Worker contract test passed.

## UI Editor 2.0 development batch — 2026-12-05

The tested development batch is on `feat/ui-editor-2-workspace`. The production site still runs the existing editor. This batch extends the workbench already on the branch.

- Explorer: ScreenGui root, Ctrl/Shift multi-selection for copying and deletion, keyboard reorder, context menu, preview-only hiding and drag lock, branch clipboard. Existing parent/child drag and drop remains.
- Canvas: custom viewport and Full HD/landscape presets, Ctrl+wheel zoom and middle-button panning. Scale Toolkit converts position and size independently in both directions, on an object or its branch, and sets TextScaled on text objects.
- Inspector: CanvasGroup, TextBox placeholder, activity, border/stroke settings, FontFace family/weight/style and three-stop UIGradient with per-stop transparency. The manifest includes 40 families with 29 local browser previews loaded on demand. A fallback is used when a font file is unavailable, including offline. Browser gradient, font and text-size rendering approximate the Roblox engine.
- Color controls: reusable SVG-free dialog with Saturation/Value plane, keyboard HSV/RGB inputs, HEX, current/original swatches, clipboard, recent and derived project colors, optional eyedropper, cancel/live preview and one undo step per apply.
- Reuse: six built-in templates and up to twelve manageable local templates, version-2 .rpui with version-1 loading, and reopenable generated .luau. The Luau importer validates embedded project data and the generated source and never evaluates a script.
- Primary files: `docs/assets/studio-editor*.mjs` and `studio-editor.css`, localized HTML and string tables, Service Worker v18, browser/site/offline audits. Uploaded font assets remain untouched.
- Verification: 54 static tests, targeted Chromium workflow and locale generation passed. See [UI_EDITOR_2_PROGRESS.md](UI_EDITOR_2_PROGRESS.md) for the complete acceptance checklist.
- Remaining: RBXMX and arbitrary Luau import, expanded Roblox object/property coverage, advanced canvas manipulation, full preset/template catalog and arbitrary gradient keypoints, saved custom color palettes and exact engine parity checks in Roblox Studio. Keep any release confined to verified scope.

## UI Editor 2.0 progress — 2026-12-05

The workbench stage lives on `feat/ui-editor-2-workspace` and is pending the full 2.0 release. Continue from this branch. The attached brief is RoProfile-UI-Editor-2.0-Complete-Prompt and the visual reference is RoProfile UI Editor Workspace.

- Workbench: moved project switching into the title bar, organized actions into File/Edit/Insert/View, placed search and the tree above insertion controls, added adjustable side panels with keyboard resizing, zoom/Fit, local save status, footer file actions and desktop shortcuts.
- Source: `docs/assets/studio-editor.mjs`, `studio-editor.css` and `locales.mjs`. The three HTML entry points and locale generator use the updated assets. Service Worker v17 precaches the new dependencies.
- Checks: 52 static tests passed. Chromium offline audit passed. Targeted Chromium audit passed for the workbench and existing editor flows, including dragging between parents and project round-trip. Visually reviewed 1920×1080 and 1366×768. The full-site browser run stopped on the footer service-status fixture before the editor section.
- Next: extend the Explorer and Properties model together. Add selection and keyboard tree workflows, typed properties and Roblox class constraints, then integrate the prepared font manifest, reusable Color Picker, palettes and gradient controls within that stage. Preserve legacy project loading and the manifest in `docs/assets/fonts/`.
- Still open in the brief: advanced canvas manipulation and device presets, the full Scale toolkit, RBXMX and generated Luau import/export, and reusable templates. Verify browser and Roblox Studio behavior before the complete release.

## CURRENT RESUME POINT — SEO 2.0 (2026-12-04)
SEO 2.0 verification and publication are complete. For any follow-up, use the publication evidence below and check live state before changing the project.
This section supersedes older status notes below. Read current main and exact-head Actions before changing code.
- User wants actual repository edits, not only plans. Repo KirillmDev/RoProfile; canonical host https://roprofile.fun/; Pages serves docs/ from main. Keep all existing English URLs, UK /uk/ and RU /ru/. 58 canonical source routes, 174 sitemap URLs. Never claim deployed/indexed or tests passed merely because a commit was pushed.
- International SEO published via 059919c19eaf9bacaba49f1a495650bbe676326b. Brand fix 8c8ed4d1a6111a2dbf1d35f2a52fb46ed280ff53. User confirmed UK/RU homepage indexing and spontaneous UK profile-page indexing. Old kirillmdev.github.io/RoProfile/ already redirects to the custom domain according to user; do NOT migrate again. Only verify representative old deep URLs and canonicals during final audit.
- SEO 2.0 completed code phases: competitor review; priority DevEx/Profile/Studio guides (a6fc3921efcae6ceeec452832265f6a3d07e440e); all six calculators (90bdd4fbb85a782ffbbaf3b2d73f7cbb2c191c8d); nine Explorer tools (4040911a9df06351d117d8b069936283b513d7e0); 16 Studio tools (94ac4c80243a87257c526542c13d0ccafa5b1198); 10 Trading Hub tools (13f7490a2954a3790bbef992778b565859f06690); DevEx 2.0 mixed-rate and reverse USD calculations (54e941994986f06c0fc31fdb55c0505e1431f14a plus following handoff commit).
- DevEx 2.0 preserves existing calculator and currency conversion; adds independent local modules devex-extra-core.mjs and devex-extra.mjs, static trilingual forms, integer-cent rounding and ceiling arithmetic. Rates imported from current calculator engine; these are estimates only, not eligibility or payout approval. No new network requests, DB or Worker changes. Offline cache v7 and regression tests updated. Actual browser/PWA/CI checks pending.
- Homepage/catalog SEO stage implemented in 22216c971fca0b374501060505af7d036c8d1a57 and following changelog commit: localized metadata, six workflow cards (three per page) with 14 direct tool links per language, preserved 49 catalog cards, updated sitemap and regression tests. SEO 2.0 changelog added in all three languages. Next and last planned stage: final audit and domain redirect spot-check. Also ensure release generation is reproducible, translation coverage is complete, all 174 canonicals/hreflang are reciprocal, and browser/PWA/mobile layouts work. Inspect actual CI failures rather than assuming success; GitHub connector has repeatedly returned empty workflow lists for recent commits. Verify Pages and IndexNow before declaring live. Do not invent search rankings or promise indexing.
- Shared source: scripts/locale-static-translations.json, locale_preview.py, locale_release.py; Studio/Trading pages generated via render-*-pages.mjs and *-guide-copy.json. Keep the English sources, translated copies and generator in agreement. All local tools remain free and no login requirement; preserve optional Workspace authentication, current APIs and quotas. No private data in query URLs.
- User prefers direct publishing after a bounded review; use expected main SHA on ref updates and do not overwrite concurrent edits. If automation cannot run, report precise blocker. User can resume in new chat with "Continue SEO 2.0 RoProfile from HANDOFF.md in main".

## Final SEO audit follow-up
- Pages run 47346461298 published 8320579f45f2. IndexNow job 145087348072 confirmed 12 published files against that commit and Bing HTTP 200 for 9 changed URLs. This is a submission receipt, not search engine indexing evidence.
- Main validation at 8320579f45f2 failed on legacy English-only metadata/footer assertions and page-wide FAQ counts. The follow-up scopes assertions by locale and guide and fixes locale generation so the offline worker no longer accumulates blank lines on rebuild.
- PR #46 merged as ea9dc95b6c81 after both GitHub validations passed. Release candidate run 47348328270 generated all 174 routes with zero missing exact-string translations. Direct production checks passed for all 174 pages, sitemap alternates, robots and four legacy redirects. Chromium verified responsive layouts and the offline pack, including mixed and reverse DevEx.
- PR #47 publishes 111 regenerated localized pages, preserving the RoProfile wordmark and current translations. It bumps the offline cache to v8 so returning offline installations pick up the new static pages. Merged as 38d78730411e. Pages run 47348953985 succeeded. IndexNow run 47348955302 matched 114 live files to the commit and returned Bing HTTP 200 for 111 URLs. The live service worker and representative EN-linked UK/RU pages matched the release. Post-merge validation and repeat generation passed. Search engine indexing is tracked separately.

## Interface polish
- PR #48 merged as 36b390ccbbc9. Exact-head browser, offline and static validations passed. Pages run 47354627959 and IndexNow run 47354629556 succeeded. Live bytes for localized home, DevEx, Explorer, Playground, updated assets and the service worker matched the published release.
- Aligned the homepage PWA panel with the main grid. Standardized share icons for calculator links, Explorer Roblox links and Playground request URLs. Calculator links retain their clipboard behavior and have localized hover and keyboard hints. Offline cache v9 includes the updated calculator assets and share icon.

## Rate history (first implementation)
- Added a trilingual DevEx and FX history page at /tools/rate-history/, a calculator handoff, and a bounded, cached Worker endpoint. Estimates apply a fixed selected DevEx rate to observed historical FX dates. Added the sourced legacy-to-standard cutoff and separate U.S. 18+ rate timeline, with responsive USD estimates for the entered amount. PR #49 merged as a2039bf11c51. Pages 47359266982 and Worker 47359268005 succeeded. Verified all three live pages and 30 fresh USD/UAH observations from the live API. IndexNow 47359267885 matched 187 files and accepted 177 URLs.

## Roblox UI Preview fixes
- UI Preview now exports a complete StarterGui LocalScript with a ScreenGui in PlayerGui. Its responsive canvas draws circular corner radii using Roblox UICorner limits. Offline cache v11. PR #50 merged as 1950678fcd16. CI passed, and the three localized pages, both UI modules and the service worker matched the live release. Generated code compiled and ran with mocked Roblox objects in Luau; Roblox Studio runtime was not exercised.
- Advanced editor idea: prototype a separate page for static import of supported Luau UI object declarations, property editing, preview and re-export. Keep arbitrary script execution out of the importer.

## Visual Roblox UI Editor
- Added /studio/ui-editor/ with local layout storage, nested Frame/TextLabel/TextButton layers, direct drag and resize, properties, device presets and executable LocalScript export. Added text-size controls to the existing UI Preview. The advanced canvas uses offsets and models layout only. PR #51 merged as 779fbebbdcd2. Exact-head browser and PWA checks passed. Pages run 47365296512 and IndexNow run 47365298706 succeeded. All three live editor pages, the localized UI Preview and versioned assets matched the release. Generated Luau ran against mocked Roblox objects; Roblox Studio runtime was not exercised.

## UI Editor Workbench
- Expanded the visual editor with fullscreen, grid snapping and free movement, an expandable object hierarchy with reparenting, seven object classes and grouped properties. Existing browser layouts migrate on load. Images export Roblox IDs and display placeholders on the canvas. Offline pack v13. PR #52 merged at be3d82b9e4aa. CI, Pages (47403536499), and IndexNow (47403537265) passed. Verified all three published editor pages, the editor modules, and the service worker.

## Visual UI Explorer
- Added layer search with parent context, object class labels, F2 rename and subtree duplication. Offline pack v14.

## UI editor controls
- Added reusable native checkbox and decorative icon styles in docs/assets/tool-controls.css. The editor opts into them with rp-check, rp-check-label and rp-tool-icon. Updated editor panels, action icons and offline pack v15.

## Visual editor projects and hierarchy
- Added up to eight browser-local projects, versioned .rpui project and branch import/export, validation without script execution, desktop hierarchy drag/drop and shortcuts, text editing, a site-themed palette and conversion to Scale. Offline pack v16. PR #55 merged at e117e8aa5a08. CI passed, Pages (47411817708) and IndexNow (47411818948) succeeded. Verified all three deployed editor pages, both editor modules, and the service worker. Roblox Studio runtime was not exercised.

## Earlier project history (historical)
## Resume here
- Repository: KirillmDev/RoProfile. Website: https://roprofile.fun/ (GitHub Pages, docs/). Main API: https://api.roprofile.fun/ (Cloudflare Worker, worker/). Separate status service: https://status.roprofile.fun/ (status-worker/).
- Last verified feature release: PR #23, main c93320cc384bd15d67ab9e46d23d4ea0d0df49b0; live publication confirmed by IndexNow 47144274081 (35 files, 31 URLs). PR #24 added production diagnostics and merged at 9018590194feb92c719eb9998a39819a22ba002c.
- Phases 1A–1D, 2A–2B, 3 implemented and deployed, but some live and visual verification remains. Phase 4 PR #18 merged; Pages and API Worker deploy succeeded; status Worker upload succeeded but smoke check received HTTP 403 (47135621744). Do not weaken Cloudflare security to make a test pass.
- Phase 5A: Experience Comparison (/compare/) and API Documentation (/api-docs/) published. Uses existing endpoints; browser tests mock API responses, not proof of live functionality.
- Phase 5B research: official Marketplace search documented at https://create.roblox.com/docs/projects/assets/api; live response unavailable, so no production discovery feature shipped.
- Phase 6 shipped; static offline package is opt-in. Native installation and optional account settings sync remain unverified/not implemented.
- Phase 7 SEO regression PR #22 merged and push checks passed. Current work: audit/production-smoke, bounded read-only public production diagnostics via GitHub Actions. Read the actual observation report before drawing conclusions; no auth or quota probes.
- Remaining Phase 5B UGC Discovery: first verify permitted public search API and supported filters/metadata, then implement a bounded cached read-only feature only where evidence supports it. Do not invent data or circumvent authentication/rate limits. If blocked, document precise reason and move to Phase 6 PWA. Phase 6 offline support limited to local tools, no caching private or authenticated data. Phase 7 SEO, regression and release.
- Still open: authenticated Workspace/OAuth, Discord interactions, quotas, broader live API/browser coverage, UGC discovery and release preparation. FX/status/profile/game smoke checks passed.

## Workflow
- The owner asks to keep implementing the agreed roadmap, combining sensible tasks in each session instead of requiring a separate message for every small change. Use feature branches, run CI, merge validated PRs and check actual deployment status. No need for the owner to manually deploy Pages. Do not claim a queued run succeeded.
- Preserve optional OAuth, local tools, EN/UK/RU, responsive layouts and accessibility. Keep current admission limits, privacy and exact calculations. No new paid service without approval. Keep main and status Worker deployments separate.
- Update all shared asset versions consistently where necessary. Maintain catalog, generated tool index, sitemap and JSON-LD for new pages. Update CHANGELOG.md and regenerate public changelog with scripts/render-changelog.mjs. Keep tests meaningful; don't suppress real failures.
- Existing GitHub Actions secrets handle deployment. Never request or expose credentials.
- After each package update this file with branch/PR/commit, exact checks and next task. If interrupted, identify the in-progress branch before making a new one. In a new chat, the owner can simply ask: "Continue RoProfile in KirillmDev/RoProfile. Read AGENTS.md, HANDOFF.md, ROADMAP.md and AUDIT.md, check latest PRs and deployments, and resume the next unfinished task."

## Current package — Changelog localization
- Phase 7 SEO regression PR #22 merged at 531f7c64c99323e481832d57c0fd61d346a97d3f; PR Validate/Website Audit 47141616829/47141616882 passed. Verify push/deployment separately.
- Branch fix/changelog-localization: 33 existing release entries and one new release translated into Ukrainian and Russian (156 titles/notes per language). English remains in the static HTML; localized spans selected from appearance preference; release search supports selected language and original English. Generated release anchors, dates, versions and original commit URLs retained. Translation coverage is mandatory in generator, static and browser regression tests. Check PR head CI and deployment before claiming live.

## Current package — Production smoke audit
- Direct web access could not open the public endpoints; that is not proof of outage. Added a same-repository PR and manual-only diagnostic workflow with 11 fixed sequential public requests, no credentials, redirects or retries, and host-specific stop on HTTP 429. Reports HTTP, schema/CORS, latency and incomplete/stale currency/status separately. Authenticated Workspace, OAuth, Discord interactions and quota usage still need separate verification. No Worker or database changes. Check actual workflow observations, then resolve confirmed issues before expanding features.

## Latest package — Marketplace capability audit
Production smoke PR #24 merged at 9018590194feb92c719eb9998a39819a22ba002c. PR validation runs 47145283139 and 47145282839 passed. Production Smoke Audit run 47145283041, observed 2026-12-03T16:00:20.238Z: all 11 checks passed. Website 174 ms, localized changelog 69 ms, health 109 ms, FX 286 ms (19/19 foreign currencies, UAH present, stale=false), public profile 1232 ms, experience 1909 ms, Playground invalid input 400 as expected in 41 ms, public stats 37 ms, status HTML 220 ms, summary 198 ms (operational), snapshot 93 ms. All other responses HTTP 200. These are single observations, not uptime or throughput measurements. Previous status 403 did not recur. Authenticated Workspace/OAuth, Discord interactions, quotas, real comparison UI and broader coverage remain open.
Branch audit/ugc-marketplace-discovery adds a bounded anonymous read-only v1 Marketplace capability probe for ordinary avatar accessories. Review the Marketplace Capability Audit logs before implementing any production feature; do not assume experimental endpoint fields or availability. No runtime changes yet.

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

## Connected Tools release
- PR #32 merged 0442646af1624f476eaa5f658d06eca2122c4f58; final PR checks 47162984304/47162984782 and push checks 47165837282/47165836975/47165836973 all succeeded. Fixed chart translation shadowing. Production read-only database check returned 85 visible samples with last bucket 2026-12-03T17:30Z; real OAuth browser session remains unverified. Android installed PWA confirmed by user screenshot.
- Branch feat/connected-tools implements validated public ID handoffs between Explorer, Workspace and API Playground, explicit save/send actions, reverse Playground links, sales-price handoff for eligible priced items, calculator query input/currency and copyable links, full calculator link from widget. No private IDs or tokens in links; no automatic persistence of incoming settings or automatic API calls except existing Explorer lookup. Offline cache v2 exact static URL list; query-bearing navigation is online-only. Three-language UI/changelog, namespace tests, browser and PWA tests pending. No DB/Worker changes. Remaining: Discord bot handoffs, deeper Studio tools, Reddit launch after verified publication. Do not claim game visits/players imply revenue; do not claim entire site works offline.

## Developer Studio UI toolkit
- Connected Tools PR #33 merged 02d168dc06034cf8321e7a485716b8502bb772d3; exact-head checks 47174583571 and 47174583521 passed. Check production publication evidence before asserting live version.
- Branch feat/studio-ui-toolkit adds six local tools: UDim2 Editor, ColorSequence Editor, NumberSequence Editor, TweenInfo Generator, single-label Roblox UI Preview, and UI Gradient Generator (color/rotation). Includes Luau output, bounded validation, catalog/navigation and EN/UK/RU labels, offline cache v3, tests, localized changelog. Fixed existing Localization Editor header shadowing. Cloud preference v1 stays on deployed 38-tool allowlist; new favorites remain local and survive restore. No DB/Worker changes. Preview is approximate, not actual Roblox rendering; no arbitrary Luau execution. CI not yet verified. Remaining CFrame Converter, proper Luau formatter (use verified parser/formatter, not regex), expanded localization validation and full cloud favorites compatibility.

- Continued UI toolkit in PR #34: first CI had 29/30 website tests and 133/134 combined tests passing; browser and static failures were stale expected catalog count 38 versus 44. Fixed counts and added CFrame Converter (XYZ angles/matrix, orthonormal validation) and Localization Validator (CSV structural, missing translations, simple named/numbered placeholder checks), bringing Studio to 16 utilities and catalog to 46. Added translated labels, static/browser/offline tests. StyLua official WASM library identified (MPL-2.0); integrate pinned locally hosted WASM after verifying browser build/API, license and size. No formatter shipped yet. Connected Tools production verified 39 files at 02d168dc0603 and IndexNow HTTP 200 for 31 URLs, push tests all passed. UI toolkit must pass exact-head tests before merge.

## Studio dedicated indexable routes
- PR #34 merged b2b7752e8ef5f98bc4066114664d7afa3427679e; exact-head tests 47181942525/47181942544/47181942607 passed. Push checks 47182328306/47182328375/47182328440 succeeded. Production verified 46 published files and IndexNow HTTP 200 for 31 URLs. Eight new local tools are live, 16 total Studio tools. Luau Formatter remains pending.
- Branch feat/studio-indexable-routes: 16 static canonical Studio pages generated from hub and route metadata via scripts/render-studio-pages.mjs, unique titles/descriptions/H1/instructions/examples/JSON-LD breadcrumbs. Hub remains a tool directory; old fragment URLs still load the intended tool. Catalog and quick navigation use new canonical paths. Favorites continue to store legacy keys to preserve cloud v1 contract, newer tools stay local. Sitemap 31→47; offline cache v4 includes 24 public local pages. No database or Worker changes. Route/static/browser/offline tests added. English SEO guide text with localized core controls and headings; full guide translations not completed. Do not claim actual search indexing until verified. Exact-head CI and publication not yet verified.

- PR #35 initial tests failed due to prefix replacement of /studio/#color inside /studio/#colorsequence and the preference fixture missing studio-routes.mjs. Fixed both using exact quoted URL mapping and explicit test fixture asset allowlist. Added all 48 per-tool guide strings in UK/RU (descriptions, instructions, limitations), static sidebar/guide translation and remaining Studio UI labels. Examples preserve code and data. Settings language dropdown uses inline SVG flags (UK/Ukraine/Russia), native fallback, persisted language and keyboard access. Added locale coverage and mobile browser selection tests. Await exact-head checks before merge, then verify IndexNow. No new backend requests or database changes. English remains the static SEO default; actual search indexing is not guaranteed.

## About RoProfile origin story
- PR #35 merged ec0060746798393597681bd761c0878d49de8da4; exact-head runs 47186522482/47186522446/47186522294 all succeeded (134 combined, 33 site, 8 preference unit tests plus browser/offline). Push runs 47190277666/47190277714/47190277611 passed; verified 57 live files and IndexNow HTTP 200 for 47 URLs.
- Branch feat/about-roprofile-story adds /about/ based on founder's account: Discord slash command for public Roblox profiles, small companion promotional site, growth into connected developer tools. No invented dates, milestones or personal information. Static English HTML with UK/RU runtime translations, responsive theme-aware design, AboutPage and breadcrumb structured data, links from home and Discord, links to seven tool sections and changelog. Sitemap 47→48. No DB, Worker, offline pack or catalog tool count changes. Tests verify translated prose and responsive layouts. Await CI and publication evidence. Search discoverability is not guaranteed by submission.

### UI Editor interface polish
See the Public Beta interface polish section of UI_EDITOR_2_PROGRESS.md for the Chromium checks and Creator Store production diagnostic. The branch starts from the published Public Beta at 64f42fe.

### Toolbar 2.0
The Public Beta toolbar work starts from 33e9df0. Settings, responsive overflow and verification are documented in UI_EDITOR_2_PROGRESS.md.

### UI hotfix
The branch starts from 5a0b8f3. Gradient and floating panel regression coverage is in the two targeted editor browser suites.

### Rendering accuracy review
The review branch tracks browser typography and Responsive UI Check changes. See UI_EDITOR_2_PROGRESS.md for the Nova Supply Shop comparison limits and the native Studio verification still needed.

PR #60 received native Nova Supply Shop acceptance at matched desktop and phone layout sizes. Remaining font metric differences are tracked in UI_EDITOR_2_PROGRESS.md.

### Project capacity review
The branch starts from the published rendering update (3e47d43). See UI_EDITOR_2_PROGRESS.md for scope and QA.

## PR 63 acceptance tracking

Continue `feat/editor-post-release` using [UI_EDITOR_MASTER_CHECKLIST.md](UI_EDITOR_MASTER_CHECKLIST.md). The checklist records the scope of the customization and overlay work, including transitions that still need implementation or verification.

PR 63 follow-up adds advanced inspector controls and extends text, scrolling and UIStroke schemas. See the master checklist for native verification and remaining scope.

PR 63 acceptance follow-up adds per-class component property layouts and a safe RichText subset with browser button feedback. See the master checklist for open integration and native checks.

### PR 63 candidate follow-up

The candidate starts at `f38bc55` on `feat/editor-post-release`. The three workflows for that base commit succeeded. See the [Master Checklist](UI_EDITOR_MASTER_CHECKLIST.md) and [local acceptance instructions](UI_EDITOR_2_RC_TEST.md) for this candidate's coverage and outstanding work.

### Follow-up candidate

PR #63 uses `feat/editor-post-release`. GitHub commit `b662858` has the same tree as local `ad12f58`. The follow-up adds component mixed values, ImageButton image states, UIStroke joins, shared modal styling and the Chromium window matrix. Website Audit on `b662858` passed the editor suites and timed out on the footer status smoke test. The updated smoke test clears that scenario's session cache before verifying fetch, cached navigation and stale handling.

### User acceptance polish for PR #63

The user confirmed Canvas movement, AnchorPoint, object dimensions and project rename in the preceding RC. This follow-up anchors resize targets to the outside of floating dialogs, centers Explorer's Add Child icon and distinguishes Roblox resources from the Asset Library. What's New displays the localized candidate on loopback and keeps the published release history. Production release requires explicit approval.

### What’s New release polish for PR #63

The December 7 release entry is shared across the localized editor catalog and Changelog. What’s New uses an icon-only close control and scrolls its notes independently of the header and actions. The browser window audit exercises the close target at three editor scales and checks that both bars stay in place during scrolling. ViewportFrame 3D rendering and VideoFrame playback remain deferred.

### GUI hierarchy hotfix

The hotfix branches from the published PR #63 merge. Supported 2D GuiObjects can contain supported GuiObjects. ViewportFrame remains a valid child, and Roblox documents that it does not render nested GuiObjects. Component-specific parenting and cycle checks remain in effect. Native Studio verification is still required for cross-branch Global ZIndex and clipping under rotation.

### Explorer visibility and overlapping layers

In Move mode, Shift-drag within the current object to move it through overlapping layers. The Explorer eye edits the GUI object's persisted Visible property and supports Undo/Redo. The existing editor-only hiding command remains independent.

### Creator Store search and results

The Toolbox submits Creator Store queries with Enter or Search. Typing and changing filters only prepare the next query. Pagination remains explicit. Creator Store results use thumbnail cards with asset title and creator, while locally available sources still filter on input.

## UI Editor 3.0 draft

Work continues on `feat/ui-editor-3`. Use [UI_EDITOR_3_MASTER_CHECKLIST.md](UI_EDITOR_3_MASTER_CHECKLIST.md) for acceptance. Existing RPUI v1–10 files retain their format. Animation-bearing projects introduce v11, keyed by clip ID and numeric GUI object ID. Canvas sampling is a pure projection over the saved nodes. Browser preview will interpret typed data only.

The draft includes an Animation Editor under View, with a searchable animation library, track recording and editing, reversible Canvas sampling, and Luau output for TweenService tracks. RPUI and RoProfile Luau containers preserve clip metadata. Pending acceptance includes browser verification of keyframe multiselect and clipboard, advanced tween timing, and all interactive scripting stages. The local Chromium renderer crashed during initial Canvas render on both the main baseline and this branch. See the checklist before advancing verification status.

LocalScript and ModuleScript are represented as regular hierarchy instances with validated inert source. Use Insert → Scripts and double-click a script in Explorer. RBXMX serializes source as ProtectedString. For standalone Luau, custom scripts are available as separate downloads because a running game script cannot write Script.Source. Visual Logic, native script import acceptance and automated demo integration remain open.

The standalone Visual Logic validator and interpreter cover class-aware events, typed values, property actions, conditions, variables, bounded repeats and calls, plus animation host hooks. The browser currently has no Visual Logic editor or runtime host. Next wire the procedure model to RPUI and scripts, then implement editing and Canvas event dispatch with cancellation.

### Sprint 2

RPUI 12 persists visual procedures and animation timing. Open Visual Logic Editor from View or a LocalScript's editor. File → Interactive Logic Demo creates a local example. Canvas Preview uses a disposable state projection, and generated RBXMX uses ObjectValue bindings plus metadata so visual references can be remapped on import. The added Chromium audit covers demo activation and the RBXMX browser-parser round trip. Native Studio validation remains open. Visual Logic source highlighting and window polish, are tracked in the checklist.

### Sprint 3

Script Editor separates editable Luau from generated Luau. The editable buffer saves on blur or mode changes, and token highlighting, line numbers, find controls and indentation are available in the source surface. The Timeline has a scrubbable ruler, grouped keyframe dragging, and playback phase preservation on pause. Explorer Object events scopes Visual Logic to one object. Branch duplicate and clipboard paste remap linked tracks and procedures, preserving manual source. Clipboard copies to another project omit procedures that require external objects.

Draft PR #70 provides a GitHub Actions artifact named RoProfile-UI-Editor-3-draft. Extract it and serve its docs directory on loopback using the enclosed README. Native Studio validation and large-project performance acceptance remain open.

### Sprint 3 corrective fixes

Canvas and Explorer share Ctrl/Cmd selection toggling. An unmodified drag on a selected Canvas object moves the existing group. Properties applies shared typography fields to selected text objects, including TextScaled, TextWrapped and RichText. The workspace audit edits mixed values and checks project reload plus RPUI, Luau and RBXMX round trips for TextLabel, TextButton and TextBox. Native Studio acceptance remains open.

### Animation workflow overhaul

Open View → Animation Editor for the docked Timeline. Use **Dock / float Timeline** to switch modes, and drag the dock's top edge to resize it. **Animation settings** contains the clip metadata and duplication/deletion. Enable **Auto Key**, choose a time, and transform the selected objects on Canvas or edit an animatable field in Properties. The Timeline stores animation keys separately from the base object values. The Value Graph can select a numeric track channel and open the ending key's interpolation settings by selecting the segment. Native TweenService playback should still be compared in Studio for the newly exposed easing curves.

Visual Logic now uses compact category blocks, inline branch sockets, insertion highlights, and per-block action menus. Middle-button drag pans the board. Its procedure model and Roblox export format are unchanged.

### Workspace modes and shared controls

Use Design, Animation, Visual Logic and Code in the workspace header. Layout widths, panel visibility, inspector column width and floating panel bounds have mode-specific preference keys. Design keeps its existing keys. Canvas zoom and pan follow the mode during the session. Animation keeps dock height and docking state separately when opened as a workspace. Mode switching uses the existing project and history. Code opens the existing source editor alongside Explorer and keeps an open-file strip per project during the session. Generated Luau continues to be a separate read-only view.

The Visual Logic board shows independent event stacks in its workspace. Drag a procedure title to place it, use the procedure map to navigate, or hold Shift when starting a block drag to move its trailing sequence. Positions are editor preferences. The RPUI schema, action interpreter and Luau generator are unchanged.

Blockly was considered under Apache 2.0. The 13.4.0 distribution lists about 626 KB for the minified core alone (before transport compression, locales and media). A pinned local build could support offline use, but would need custom blocks and an adapter between Blockly serialization and RPUI procedures. This draft keeps the existing native modules and PWA cache.

References: https://www.npmjs.com/package/blockly?activeTab=code and https://cdn.jsdelivr.net/npm/blockly/
