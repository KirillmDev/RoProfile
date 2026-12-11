# Changelog

## RoProfile UI Editor 2.0 — Initialization and activity — 2026-12-11
- Added a localized editor loading screen with recovery and offline support.
- Added consent-based aggregate editor activity with period filters, lifetime totals and a chart.

## RoProfile UI Editor 2.0 — Asset insertion and inspector fixes — 2026-12-08
- Creator Store insertion accepts a Roblox decal ID when the search result has no texture ID.
- Kept the Scale Toolkit visible when the selection changes and limited Properties to applicable fields and menus that fit the panel.

## RoProfile UI Editor 2.0 — Toolbox cards and scrolling — 2026-12-07
- Unified Toolbox thumbnail cards with Assets Library and restored continuous native scrolling through Toolbox results and actions.
- Drag from the full asset card. On drop, the editor checks missing Image IDs with Roblox and explains when an image cannot be inserted.

## RoProfile UI Editor 2.0 — Toolbox UX hotfix — 2026-12-07
- Drag Creator Store assets with a verified Image ID onto the Canvas, use the asset context menu and open Roblox creator profiles from search results.
- Scroll from nested lists into their parent panels, and use editor context menus while retaining native text editing menus.

## RoProfile UI Editor 2.0 — Creator Store and layer controls — 2026-12-07
- Search Creator Store with Enter or Search and browse results as thumbnail cards.
- Shift-drag in Move mode to move the selected layer through overlaps, and toggle Visible directly in Explorer.

## RoProfile UI Editor 2.0 — GUI hierarchy hotfix — 2026-12-07
- Allow supported GUI classes to contain other GUI objects, with consistent Explorer, Properties, insertion and project-import rules.

## RoProfile UI Editor 2.0 — Workspace refinements — 2026-12-07
- Localized workspace startup, release notices, settings and commands in English, Russian and Ukrainian.
- Added toolbar and inspector customization with ordering, visibility, draft changes, and persistent settings.
- Improved the inspector with advanced and read-only properties, mixed component values, batch undo, and keyboard navigation.
- Unified headers and actions across editor windows, corrected window bounds and reset behavior, and restored Explorer focus after tree updates.
- Added persistent canvas guides, independent measurement overlays, and more accurate transformed AnchorPoint indicators.
- Expanded Roblox interchange for text, directional selection, image button states, scrolling, stroke joins, button modality and video asset settings.
- Pinned resize grips to floating window corners, centered the Explorer add-child icon, and distinguished Roblox resources from the Asset Library.
- Redesigned What’s New with a centered close icon, independently scrolling notes and a fixed header and footer.

## RoProfile UI Editor 2.0 — Workspace & Assets Library — 2026-12-06
- Browse 394 Kenney UI assets, including color variants.
- Resize floating tools and zoom around the canvas cursor.
- Property fields scroll independently of the inspector header.

## RoProfile UI Editor 2.0 — Project capacity — 2026-12-06
- Expanded project capacity to 500 GUI objects and 2,000 instances, with larger imports, browser storage for large workspaces and a Project Usage panel.

## RoProfile UI Editor 2.0 — Rendering accuracy — 2026-12-06
- Improved scaled text fitting and responsive checks for clipping, overlaps and small touch targets.

## RoProfile UI Editor 2.0 — UI hotfix — 2026-12-06
- Stabilized gradient keypoints and icon buttons, aligned floating panel headers, and improved transparency controls in narrow panels.

## RoProfile UI Editor 2.0 — Toolbar 2.0 — 2026-12-06
- Added labeled toolbar groups, Classic, Compact and Large modes, keyboard shortcut tooltips, and a menu for tools that do not fit.

## RoProfile UI Editor 2.0 — Interface polish — 2026-12-06
- Refined Properties and floating panel controls and kept context menus scoped to the active tool.
- Expanded Gradient Editor with live preview, preset cards, draggable color and transparency keypoints, and direct sequence controls.

## RoProfile UI Editor 2.0 — Public Beta — 2026-12-06
- Published the UI Editor 2.0 workspace with independent Roblox GUI components, Explorer and Properties, responsive previews, Creator Store Toolbox, templates, local projects, and RBXMX and Luau export.
- Fixed Explorer drag selection and added direct access from Developer Studio, the tool catalog, site search, and the homepage.

## RoProfile — UI Editor workbench and reusable projects — 2026-12-05
- Added multi-selection in Explorer, FontFace, gradient and color controls, UI Scale Toolkit, local templates and reopenable Luau files.

## RoProfile — UI editor projects and shortcuts — 2026-12-04
- Added browser projects, portable project and branch files, drag-and-drop hierarchy, desktop shortcuts, a color palette and Scale conversion.

## RoProfile — UI editor design system — 2026-12-04
- Unified UI editor checkboxes, field sizes and panel actions and added shared tool styles and icons.

## RoProfile — UI Explorer search and duplication — 2026-12-04
- Added object search with parent context, branch duplication, and quick renaming in the visual UI editor.

## RoProfile — UI Editor Workbench — 2026-12-04
- Expanded the UI Editor with fullscreen, configurable grid snapping, hierarchy controls, more Roblox objects and grouped properties.

## RoProfile — Visual Roblox UI Editor — 2026-12-04
- Added a visual Roblox UI editor with a layer tree, drag and resize, text styling and LocalScript export. UI Preview now supports text size.

## RoProfile — Roblox UI Preview fixes — 2026-12-04
- Fixed standalone LocalScript exports in UI Preview and matched browser corner geometry to Roblox UICorner.

## RoProfile — DevEx and Currency Rate History — 2026-12-04
- Added charts for historical USD exchange rates and Earned Robux estimates using a selected DevEx rate.

## RoProfile — Interface polish — 2026-12-04
- Aligned the homepage app panel with the page grid and standardized the share icon on buttons that copy links.

## RoProfile — SEO 2.0 — 2026-12-04
- Expanded English, Ukrainian and Russian guides, practical examples and FAQs for calculators, Explorer, Developer Studio and Trading Hub.
- Added local mixed-rate DevEx and reverse USD-to-Earned-Robux calculations without requiring an account.
- Improved homepage and catalog metadata and added task-focused links to existing tools while preserving all public routes.

## About RoProfile — 2026-12-03
- Added a dedicated About page explaining the origin of RoProfile, its name, and how the Discord bot evolved into a developer platform.
- Added English, Ukrainian and Russian story content, links to the main tools, crawlable metadata and a sitemap entry.

## Developer Studio — Dedicated Tool Pages — 2026-12-03
- Completed Ukrainian and Russian Studio guides and added a language selector with inline country flags in Settings.
- Added 16 directly accessible Studio pages with unique search metadata, canonical URLs, examples and usage notes, generated from one shared template.
- Updated the catalog, quick navigation and sitemap while preserving old fragment links and compatible cloud favorite keys.
- Expanded the opt-in offline pack to all 16 dedicated Studio pages and added route, metadata, compatibility and offline tests.

## Developer Studio — UI Toolkit — 2026-12-03
- Added bidirectional XYZ CFrame conversion and a localization audit for empty translations and simple placeholder mismatches.
- Added UDim2, ColorSequence, NumberSequence, TweenInfo, UI Preview and UIGradient tools with validated Luau output.
- Added interactive previews, catalog entries, localized controls and optional offline support; all processing stays in the browser.
- Fixed a localization editor rendering error and preserved local favorites for new tools without changing the cloud storage contract.

## RoProfile Connected Tools — 2026-12-03
- Connected Explorer, Workspace and API Playground using validated public identifiers and explicit confirmation before saving or sending requests.
- Added calculator links with validated inputs and currency, sales-price handoffs from Explorer, and full calculator links from Workspace widgets.
- Updated the optional offline pack and added regression tests without caching account data or increasing backend limits.

## Workspace — Responsive & Analytics Polish — 2026-12-03
- Expanded translations for analytics, collection dialogs, tracking states and empty views.
- Improved narrow-screen controls, keyboard focus and chart table overflow handling.
- Added browser checks for all five Workspace modes and synthetic automatic analytics, comparison, activity and goals.

## Workspace — Customizable Calculator Widgets — 2026-12-03
- Added custom widget titles, duplication, input reset and individual or global collapsing while keeping results visible.
- Added calculator search and Earnings and Sales starter packs without replacing existing widgets or exceeding the eight-widget limit.
- Expanded Ukrainian and Russian Workspace localization and added browser tests for local widget persistence and customization.

## Workspace — Collections & Analytics Quality — 2026-12-03
- Added collection search, an unassigned-resource view, and confirmed bulk moves limited to the visible resources.
- Improved analytics with exact period coverage, missing-data handling, unique-universe totals and weighted daily averages.
- Added cloud connection recovery, guarded account transitions and regression tests without changing storage limits.

## Workspace — Resource Management & Navigation — 2026-12-03
- Redesigned Workspace navigation with dedicated settings, overview shortcuts, responsive resource cards and list layout.
- Added persistent local resource sorting, search clearing, filtered refresh and export, and visible progress.
- Improved request deduplication and rate-limit handling, preserved legacy guest bookmarks, and added regression coverage.

## Cloud Preferences — 2026-12-03
- Added optional manual cloud saving and restoration of appearance, language, currency and favorite tool shortcuts for signed-in Workspace users.
- Added owner-isolated storage, revision conflict checks, explicit confirmation and cloud deletion without changing guest mode or analytics retention.
- Localized the responsive preference panel and privacy notice in English, Ukrainian and Russian.

## Changelog localization — 2026-12-03
- Localized all release titles and notes in Ukrainian and Russian, while preserving original dates, version identifiers and commit links.
- Added language-aware release search and mandatory translation coverage in changelog generation.

## RoProfile App — Offline Tools — 2026-12-03
- Added a web app manifest and optional offline download controls for supported browsers.
- Added an explicit static offline package for Developer Studio and all six calculators, without caching API responses, accounts or Workspace.
- Added a real Chromium offline test and static precache validation. Currency updates and online resource searches still require internet.

## Professional Tools — Experience Comparison & API Documentation — 2026-12-03
- Added Experience Comparison for up to four public Roblox experiences with explicit Place and Universe identifiers, existing cached Game Explorer requests, observation times and missing-value handling.
- Added standalone API Documentation for 16 existing read-only routes, supported parameters, Playground endpoints, admission limits, caching and errors.
- Integrated both tools into the catalog, global search, favorites, related-tool links and sitemap; added responsive styles and EN, UK and RU UI strings.
- Added typed identifier and rating regression cases and mocked browser checks for the comparison and documentation pages. No new Worker routes, increased limits or database changes.

## Infrastructure & Performance — Phase 4 — 2026-12-03
- Added a compact service status footer using a cached projection of the scheduled monitoring snapshot, with explicit stale and unavailable states.
- Hardened cache record validation and rechecked upstream cooldowns after waiting for capacity.
- Separated status Worker tests from the API Worker and restricted production deployment triggers to runtime dependencies.
- Added local simulated traffic tests for 10, 25 and 50 simultaneous clients, preserving existing admission limits and avoiding live upstream load.
- Added browser checks for status cache reuse and stale observation handling.

## Design System 3.0 — Navigation & Composition — 2026-12-03
- Balanced the six homepage tool cards into two equal rows on desktop and refined shared chart panels, warnings and empty states.
- Added a global quick navigation dialog with Ctrl/Cmd+K and a mobile header search button, covering all 36 catalog tools and six main destinations.
- Added local favorite tools with pin, remove and reorder controls, homepage shortcuts and access from the catalog.
- Added local Explorer history for successful resource visits, using typed identifiers, a 30-entry cap and 30-day retention, with deletion and clear controls.
- Added catalog index consistency and browser regression tests for search, favorite persistence, resource history and mobile layout. No new API requests or database changes.

## Design System 3.0 — Foundation — 2026-12-03
- Introduced shared spacing, corner radius, surface, focus and interaction tokens across all 29 sitemap pages.
- Unified primary and secondary buttons, panel styling, selected controls, page typography and responsive card spacing while preserving existing page layouts.
- Improved primary button contrast for all existing theme and accent combinations, compact density and reduced-motion behavior.
- Extended browser regression checks for computed styling, mobile and desktop layouts, theme switching and accessibility.

## Website Quality Audit — Phase 1D — 2026-12-03
- Improved responsive layouts and keyboard focus in Developer Studio, Workspace and API Playground.
- Cleared obsolete local editor results on input changes and prevented asynchronous file imports from updating a different tool.
- Improved Workspace resource identity checks, image fallbacks, local guest recovery and handling of unknown manual history values.
- Improved Playground handling of non-JSON HTTP errors, saved request history and obsolete conversion messages.
- Added Ukrainian and Russian translations for editor operations and Workspace recovery; extended mocked browser regression coverage.

## Website Quality Audit — Phase 1C — 2026-12-03
- Refined responsive Explorer field grids, connected resource cards, mobile actions and verified identity presentation.
- Improved Explorer response validation, image fallbacks and typed identifier links; preserved compact mode and existing public endpoints.
- Fixed Trading Hub stale responses after tab changes and comparison clearing, thumbnail fallback caching and unknown RAP totals.
- Preserved fractional recorded sale prices, UTC day boundaries and missing-day chart gaps; distinguished recorded zero volume from missing observations.
- Extended static and browser regression coverage for resource routing, owner links, inventory pagination and market charts with mocked API data.

## Website Quality Audit — Phase 1B — 2026-12-03
- Refined homepage spacing, tool cards, responsive catalog filters and all six calculator interfaces.
- Localized calculator input validation, recalculated results and statistics messages; added currency loading and failure recovery controls while preserving base calculations.
- Added search category counts and verified the catalog's local destinations and icons with regression tests.
- Added a browser audit workflow with mocked API responses for responsive layouts, calculator interaction and language/theme checks. No additional production monitoring or database requests.

## Website Quality Audit — 2026-12-03
- Synchronized shared navigation, appearance, localization and interface asset versions across all 29 sitemap pages.
- Improved homepage statistics card alignment and narrow-screen layout, mobile settings controls and keyboard focus restoration.
- Fixed Playground saved-request normalization, comparison refresh and filtered change counts; compacted mobile panels.
- Recorded static audit findings and remaining live-browser verification work without changing Workers, Supabase or public API behavior.

## API Playground 2.0 / Currency System 1.0 — 2026-12-03
- Expanded the fixed public endpoint catalog to 11 endpoints, with category filters, local saved requests, syntax-highlighted JSON, request metrics, cache details and public API documentation.
- Added 20 display currencies to web calculators using USD reference rates from Frankfurter, a shared daily cache and explicit rate dates. Original Robux and DevEx USD calculations remain unchanged; conversions are illustrative only.
- Added shared currency preferences, localized controls and a public release history generated from this changelog.
- Added regression coverage for allowlisted requests, currency conversion and changelog consistency. No changes to Supabase or the separate status Worker.

## RoProfile Status 1.2 — 2026-12-03
- Redesigned service overview, identity cards, status badges and responsive history layout.
- Added 7/30/90-day history controls and keyboard/touch daily inspection using recorded data only.
- Added snapshot age, scheduled-check clock, persistent theme and motion preferences with reduced-motion support.
- Retain the previous snapshot when refresh fails and display stale data warnings. No new polling, KV writes or monitoring probes; SEO preserved.
- Added isolated interaction tests; main API Worker unchanged.

## RoProfile Status 1.1 — 2026-12-03
- Added indexable HTML, canonical URL, title and description, Open Graph and social card metadata, structured data, favicon, robots.txt and a dedicated sitemap.
- Added localized explanatory content and a crawlable homepage footer link. The JSON status endpoint remains crawlable for rendering but is marked noindex.
- Added independent SEO regression tests and status-only deployment checks. Monitoring, KV storage, main API source and configuration remain unchanged.

## RoProfile Status 1.0.1 — 2026-12-03
- Isolate the browser script from Wrangler's server bundle to prevent missing helper references at runtime.
- Execute the served script in regression tests and explicitly target only `roprofile-status` in CI.
- Revalidate HTML on refresh; preserve existing monitoring storage, domain and schedule.

## RoProfile Status 1.0 — 2026-12-03
- Added a standalone Cloudflare Worker status page, five-minute public endpoint probes, cached KV snapshots, 90-day observed availability history and recent status changes.
- Added responsive EN/UK/RU UI, automatic light/dark theme and stale-data detection. Independently unverified integrations remain explicitly unmonitored.
- Initially deployed manually to status.roprofile.fun; automatic deployment was subsequently configured in GitHub Actions.

## Explorer 3.3 — 2026-12-03
- Added UGC sale location information to Asset and Limited Explorer using public Roblox metadata when available.
- Resolve explicit eligible universe IDs in a cached batch and link to Game Explorer and Roblox when a root place is known.
- Preserve unknown sale types, distinguish configured sale locations from actual availability, and add responsive localized UI and regression coverage.

## Connected Explorer 3.2 — 2026-12-03
- Added clickable creator and owner fields with typed profile and community links, and responsive identity cards with verified badges, avatars/icons and public member/follower counts when available.
- Added explicit Universe ID search to Game Explorer, badge-to-experience navigation, and cross-links between place/universe identifiers.
- Added links to included bundle assets and to prefilled Trading Hub market history and public inventory searches.
- Added public game approval rating, genre, access price and copying permission when available.
- Updated Ukrainian and Russian translations, cache versions and regression tests. Related detail lookup failures do not block primary results; unsupported ID namespaces remain unlinked.

## Tool catalog / Trading Hub 1.3 — 2026-12-03
- Added a searchable catalog of 36 direct tool and utility links with category filters, multilingual search and responsive cards. Existing pages remain independent.
- Aligned inventory card layouts and improved desktop width and mobile sizing.
- Market price charts connect observed values with dashed segments across missing dates; no synthetic daily values are added.
- Extended preference-aware animations to inventory cards, catalog and trading charts.
- Added English, Ukrainian and Russian catalog and chart labels.
- Restored the changelog from verified commit history. Historical sections without a confirmed release number are dated rather than assigned invented versions.

## Trading Hub 1.2.1 — 2026-12-02
- Fixed hidden lazy-loaded thumbnails, compacted cards and linked Limited Explorer directly.
- Added verified asset-type routing and actionable wrong-explorer warnings; preserve ambiguous numeric ID handling.
- Added Trading Hub and Explorer routing localization (EN/UK/RU), regression tests and AGENTS.md.
- Reference: [3a36c3c](https://github.com/KirillmDev/RoProfile/commit/3a36c3c).

## Trading Hub 1.2 — 2026-12-02
- Added inventory search, filtering, sorting, eight-card pagination, thumbnail batches, asset links and extra market metadata.
- Distinguished recorded price points and volume bars; added cached, rate-limited thumbnail API and mock concurrency tests.
- Reference: [9e748b9](https://github.com/KirillmDev/RoProfile/commit/9e748b9).

## Trading Hub 1.1 / 1.1.1 — 2026-12-02
- Expanded the initial trading tools with public inventory and Roblox sale history; corrected modern collectible RAP using Marketplace Sales.
- Parallelized metadata retrieval, increased client timeout, bounded server requests and added deployment checks.
- References: [c6ec14b](https://github.com/KirillmDev/RoProfile/commit/c6ec14b), [3fec2c4](https://github.com/KirillmDev/RoProfile/commit/3fec2c4).

## Trading Hub 1.0 and platform polish — 2026-12-02
- Launched Limited comparison, trade and resale calculations, local watchlist and journal ([0e1b08c](https://github.com/KirillmDev/RoProfile/commit/0e1b08c)).
- Improved SEO metadata, structured data, tool guides and IndexNow delivery ([8b52a8a](https://github.com/KirillmDev/RoProfile/commit/8b52a8a)).
- Added preference-aware motion, refreshed favicon, unified footer, calculator number formatting and validation, and reversible analytics consent.
- Redesigned Explorer cards, resource icons and actions ([c6420ca](https://github.com/KirillmDev/RoProfile/commit/c6420ca)).
- Launched Developer Studio with eight browser utilities and improved CSV and large JSON identifier handling ([be99efb](https://github.com/KirillmDev/RoProfile/commit/be99efb)).
- Rebuilt API Playground with JSON inspection, comparisons, request history and ID resolution ([4bef1cf](https://github.com/KirillmDev/RoProfile/commit/4bef1cf)).
- Upgraded Workspace analytics charts, trends and data health; removed OAuth approval notices following launch.
- Separated web platform and Discord product pages and introduced public aggregate platform statistics and command counters.

## Workspace, Explorer and localization — 2026-12-01
- Added public game, community, asset, Limited, bundle, badge and game pass explorers, compact reports, universal search and Place-to-Universe conversion.
- Added shared English, Ukrainian and Russian interface/Discord translations, shared icon packs and categorized command directory.
- Introduced API Playground and Developer Workspace; connected Roblox OIDC and private Supabase bookmarks ([a76b073](https://github.com/KirillmDev/RoProfile/commit/a76b073)).
- Added resource collections, private analytics, opt-in experience tracking, activity heatmaps, comparisons, milestones, local goals and calculator widgets.
- Improved Workspace navigation, cached metadata, touch/keyboard widget reordering, mobile menus and responsive layouts.
- Rebuilt homepage around the developer platform and universal search ([ca45b04](https://github.com/KirillmDev/RoProfile/commit/ca45b04)).
- Added IndexNow deployment integration, domain contact links and community invite updates; improved API cooldown handling and optional provider support.

## 1.8.1 — Responsive Design (2026-11-30)
- Constrain decorative overflow and intrinsic grid widths; improve mobile navigation, touch targets, form sizing and small-screen layouts.
- Refresh website asset versions. Backend remains 1.8.0.

## 1.8.0 — Roblox Calculators (2026-11-30)
- Six local web calculators, dedicated indexable pages, navigation and sitemap.
- Shared integer-arithmetic engine and six Discord interaction handlers; separate registration required.
- Explicit fee assumptions, DevEx rate selection, rounding and validation tests.
- No new paid infrastructure, storage or external API requests for calculations.

## 1.7.1 — Custom domain (2026-11-30)
- Canonical website moved to https://roprofile.fun/ and public API to https://api.roprofile.fun/.
- Updated sitemap, robots.txt, Open Graph, structured data, favicon and Discord website links.
- Retained the legacy Discord interactions endpoint, allowed the old web origin during migration, and declared the API custom domain in Wrangler.
- Existing KV binding and secret-preservation settings retained.

## 1.7.0 — Cloud infrastructure (2026-11-30)
- Optional global Workers KV cache with automatic expiration and local fallback.
- Open Cloud headshot generation with bounded polling and legacy fallback; full-body avatars retain the public API pending compatibility verification.
- Health endpoint reports configured integrations, not upstream connectivity.
- Added mocked integration tests.

## 1.6.0 — API reliability (2026-11-30)
- Shared public-data cache for Discord and web, request deduplication, bounded stale fallback, upstream cooldown and retry handling.
- Best-effort API request protection and freshness metadata.
- Automated cache tests and pre-deployment checks.
- Open Cloud migration remains optional and pending compatibility validation.

## 1.5.1 — Website
- Lookup input fixes and creator credits.

## 1.5.0 — Website
- Appearance preferences, themes, responsive layout and motion controls.

## 1.4.2 — Bot
- Expanded application emoji support, command directory and bot information.

## 1.4.0
- Report presentation controls and web comparison tools.

## 1.3.0
- GitHub Pages, Cloudflare API and nine Discord commands.

## 1.0.0
- Initial Discord bot.
