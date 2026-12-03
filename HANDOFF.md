# RoProfile — continuation handoff

Updated 2026-12-03. Read AGENTS.md, ROADMAP.md, AUDIT.md and this file before editing. GitHub is the source of truth; recheck current main, open PRs and latest workflow results rather than assuming this snapshot is current.

## Resume here
- Repository: KirillmDev/RoProfile. Website: https://roprofile.fun/ (GitHub Pages, docs/). Main API: https://api.roprofile.fun/ (Cloudflare Worker, worker/). Separate status service: https://status.roprofile.fun/ (status-worker/).
- Last verified feature release: PR #19, main b79e724870395175cbd318c91befddb1991668a3. Pages 47138312968, Validate 47138313462, Website Audit 47138313571, IndexNow 47138313514 all succeeded. 31 sitemap pages, 38 tools.
- Phases 1A–1D, 2A–2B, 3 implemented and deployed, but some live and visual verification remains. Phase 4 PR #18 merged; Pages and API Worker deploy succeeded; status Worker upload succeeded but smoke check received HTTP 403 (47135621744). Do not weaken Cloudflare security to make a test pass.
- Phase 5A: Experience Comparison (/compare/) and API Documentation (/api-docs/) published. Uses existing endpoints; browser tests mock API responses, not proof of live functionality.
- Next: Phase 5B UGC Discovery: first verify permitted public search API and supported filters/metadata, then implement a bounded cached read-only feature only where evidence supports it. Do not invent data or circumvent authentication/rate limits. If blocked, document precise reason and move to Phase 6 PWA. Phase 6 offline support limited to local tools, no caching private or authenticated data. Phase 7 SEO, regression and release.
- Still open: real FX, live comparison and other API checks; authenticated Workspace; real telemetry and quota baseline, independent monitoring, remaining visual review. Check AUDIT.md.

## Workflow
- The owner asks to keep implementing the agreed roadmap, combining sensible tasks in each session instead of requiring a separate message for every small change. Use feature branches, run CI, merge validated PRs and check actual deployment status. No need for the owner to manually deploy Pages. Do not claim a queued run succeeded.
- Preserve optional OAuth, local tools, EN/UK/RU, responsive layouts and accessibility. Keep current admission limits, privacy and exact calculations. No new paid service without approval. Keep main and status Worker deployments separate.
- Update all shared asset versions consistently where necessary. Maintain catalog, generated tool index, sitemap and JSON-LD for new pages. Update CHANGELOG.md and regenerate public changelog with scripts/render-changelog.mjs. Keep tests meaningful; don't suppress real failures.
- Existing GitHub Actions secrets handle deployment. Never request or expose credentials.
- After each package update this file with branch/PR/commit, exact checks and next task. If interrupted, identify the in-progress branch before making a new one. In a new chat, the owner can simply ask: "Continue RoProfile in KirillmDev/RoProfile. Read AGENTS.md, HANDOFF.md, ROADMAP.md and AUDIT.md, check latest PRs and deployments, and resume the next unfinished task."

## In-progress release checkpoint
- Phase 5B: official Marketplace V2 is experimental; actual response could not be retrieved through available web access. No speculative discovery feed implemented. See AUDIT.md for official references. Resume only after verifying response data and allowed parameters.
- Phase 6A: /app/ install center, manifest, opt-in offline cache of public static files for six calculators and Studio, removal controls and regression tests. Original branch feat/pwa-and-handoff / PR #20 conflicted with two new main documentation commits; changes are being carried forward on feat/pwa-release, preserving the main handoff and rules. Confirm current PR, exact head CI and Pages deploy before claiming publication. No Worker or Supabase runtime changes.
- For future releases, update offline-assets.js and increment its cache version when offline dependencies change. Do not cache authenticated or API responses. OS-level app installation and production offline behavior remain separate verification tasks.
