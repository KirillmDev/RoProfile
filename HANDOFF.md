# RoProfile — continuation / handoff
Updated 2026-12-03. Read this file, AGENTS.md, ROADMAP.md and AUDIT.md when continuing in a new conversation. Check the actual GitHub main HEAD, open PRs and deployment runs before modifying anything: this document records the last verified checkpoint, not a substitute for GitHub.
 
## Project
- Repository: KirillmDev/RoProfile. Public website: https://roprofile.fun/ (GitHub Pages from docs/). API: https://api.roprofile.fun/ (Cloudflare Worker roprofile). Standalone status: https://status.roprofile.fun/ (roprofile-status).
- The existing GitHub Actions deploy credentials, Cloudflare bindings and Supabase auth/storage must be preserved; never request or reveal secrets. No additional paid services without approval. Status-only changes must not redeploy the main Worker.
- Public/local tools are usable without OAuth. Roblox OAuth via Supabase is for cloud Workspace. EN/UK/RU, existing themes, three accents, compact density and optional motion should remain supported.
- User wants actual code changes, tested PRs and automatic publication rather than lengthy advice. Batch coherent stages, report briefly in Russian; do not ask the user to repeat this roadmap.

## Last verified release
PR #19, main b79e724870395175cbd318c91befddb1991668a3; Pages run 47138312968, Validate 47138313462, Website Audit 47138313571 and IndexNow 47138313514 all succeeded. 31 public pages and 38 catalog tools. Phase 5A introduced /compare/ and /api-docs/.
Earlier PRs: #11 Playground 2.0, global currency and Changelog; #12–15 audit; #16 design foundation; #17 command palette/favorites/Explorer history and composition; #18 cache validation, separate Worker deploys and status footer; #19 professional tools.
Phase 4 Pages 47135619648 and main Worker deployment 47135621577 succeeded. Status Worker upload succeeded but external verification 47135621744 got HTTP 403. Do not mark live verification successful or relax security to make the check pass.

## Current work and next actions
- Branch feat/pwa-and-handoff: Phase 6 app installation and explicitly opt-in offline support for six local calculators and Developer Studio. Verify PR/head/CI and publication, then update checkpoint in this file. Do not cache API, auth, private responses or claim remote functionality works offline. Account sync remains separate.
- UGC Discovery (Phase 5B) remains unverified. Official reference https://create.roblox.com/docs/cloud/reference/domains/catalog lists GET /v2/search/items/details, experimental/no cookie required. Older reference https://create.roblox.com/docs/projects/assets/api documents V1; current response could not be verified. Do not implement a fake discovery feed, use undocumented parameter guesses as confirmed facts or bypass rate limits. Verify actual response schema and supported filters first.
- Next after the PWA: finish permitted UGC discovery if verified, production smoke checks and Phase 7 SEO/release. Remaining checks: real exchange rates, real comparison responses, authorized Workspace, production quotas/latency, real thumbnails and full visual/accessibility review. The mock browser suite does not prove live upstream reliability.
- Keep the roadmap/checkpoints honest. Release process: branch from current main, modify scoped files, tests, PR, inspect CI for exact head SHA, merge validated PR, check Pages and affected Worker deployments. Do not call queued deployment successful. Avoid duplicate PRs. Update CHANGELOG.md and regenerate public history (node scripts/render-changelog.mjs), catalog + tool-index and sitemap for new tools, cache-bust modified shared assets. When offline assets change, update offline asset inventory/cache version too.
 
## Starting a new chat
Send: "Продолжи разработку RoProfile в KirillmDev/RoProfile. Прочитай HANDOFF.md, AGENTS.md, ROADMAP.md и AUDIT.md в main, проверь открытые PR и последние деплои, продолжи текущий этап. Не повторяй завершённые задачи."
If a branch is not yet merged, read its latest HANDOFF.md and the actual PR. Do not assume work is running between chats.
