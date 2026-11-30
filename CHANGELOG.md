# Changelog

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
