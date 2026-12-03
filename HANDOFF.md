# RoProfile — continuation handoff

Updated 2026-12-03. Read AGENTS.md, ROADMAP.md, AUDIT.md and this file before editing. GitHub is the source of truth; recheck current main, open PRs and latest workflow results rather than assuming this snapshot is current.

## Resume here
- Repository: KirillmDev/RoProfile. Website: https://roprofile.fun/ (GitHub Pages, docs/). Main API: https://api.roprofile.fun/ (Cloudflare Worker, worker/). Separate status service: https://status.roprofile.fun/ (status-worker/).
- Last verified feature release: PR #23, main c93320cc384bd15d67ab9e46d23d4ea0d0df49b0. PR Validate/Website Audit 47143153234/47143153499 passed, push Validate/Website Audit/IndexNow 47144274136/47144274759/47144274081 passed; IndexNow directly verified 35 live files and Bing accepted 31 URLs. Changelog supports all 34 releases in EN/UK/RU.
- Phases 1A–1D, 2A–2B, 3 implemented and deployed, but some live and visual verification remains. Phase 4 PR #18 merged; Pages and API Worker deploy succeeded; status Worker upload succeeded but smoke check received HTTP 403 (47135621744). Do not weaken Cloudflare security to make a test pass.
- Phase 5A: Experience Comparison (/compare/) and API Documentation (/api-docs/) published. Uses existing endpoints; browser tests mock API responses, not proof of live functionality.
- Phase 5B research: official Marketplace search documented at https://create.roblox.com/docs/projects/assets/api; live response unavailable, so no production discovery feature shipped.
- Phase 6 shipped; static offline package is opt-in. Native installation and optional account settings sync remain unverified/not implemented.
- Phase 7 SEO regression PR #22 merged and push checks passed. Current work: audit/production-smoke, bounded read-only public production diagnostics via GitHub Actions. Read the actual observation report before drawing conclusions; no auth or quota probes.
- Remaining Phase 5B UGC Discovery: first verify permitted public search API and supported filters/metadata, then implement a bounded cached read-only feature only where evidence supports it. Do not invent data or circumvent authentication/rate limits. If blocked, document precise reason and move to Phase 6 PWA. Phase 6 offline support limited to local tools, no caching private or authenticated data. Phase 7 SEO, regression and release.
- Still open: real FX, live comparison and other API checks; authenticated Workspace; real telemetry and quota baseline, independent monitoring, remaining visual review. Check AUDIT.md.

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
