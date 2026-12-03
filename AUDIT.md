# RoProfile quality audit
Started 2026-12-03. Phase 1A: static inventory and shared UI fixes.

## Evidence and scope
- Read the source of all 29 sitemap pages. Each has the declared canonical URL, one H1, and no duplicate IDs found by the static scan.
- Prior release PR #11: GitHub Validate, Cloudflare deployment and IndexNow runs completed successfully (47114606701, 47114606678, 47114606787). Live Playground, FX and status endpoints could not be accessed from the available web tool; this is not evidence of an outage.
- This pass does not change Worker code, Supabase, OAuth, API limits or data calculations.

## Findings
| ID | Scope | Severity | Evidence / observed source behavior | Fix in phase 1A |
|---|---|---|---|---|
| A01 | All 29 pages | Medium | Shared app/preferences/i18n versions differed between pages, so browsers could keep older navigation/preferences resources. | Unified version references. |
| A02 | Homepage / mobile | Low | Five statistics cards in a two-column grid leave an orphaned last tile; labels and values can align unevenly. | Intentional responsive 5/3+2/2+2+1 layouts and aligned values. |
| A03 | Global preferences | Medium | Currency reset depended on an asynchronous module import and a separate reset listener. | Reset currency in the primary reset handler before reload; keep event synchronization. |
| A04 | Mobile navigation/settings | Low | Escape closed mobile menu without returning focus; long select labels shared a narrow row. | Restore focus; stack select controls at narrow widths; explicit focus outlines. |
| A05 | Playground | Medium | Pinning a comparison baseline did not re-render comparison until a subsequent interaction; filtered change count used unfiltered data. | Immediate render; count displayed changes. |
| A06 | Playground | Medium | Malformed/duplicate saved request entries could be retained. | Validate and normalize saved requests; cap at 40. |
| A07 | Playground / mobile | Low | Repeated GET badge, open saved panel, empty resolution row and wide controls. | Compact layout, collapsible saved panel, focus styling, wrap controls. |

## Remaining verification
- Actual browser screenshots and interaction checks at 360/390/768/1440px; dark/light/system, EN/UK/RU, motion settings and keyboard navigation. Static CSS inspection is not a substitute.
- Audit link and asset targets, 404/legacy routes, full catalog coverage, live endpoint responses including current FX, all calculator outputs, Explorer errors and links, Trading Hub, Studio, Workspace guest/authenticated modes, Discord integration and status subdomain.
- Do not mark the full audit complete until these have been checked or explicitly recorded as blocked.
- Continue phase 1 in smaller groups: shared UI/home/catalog/calculators; Explorer/Trading; Playground/Studio/Workspace; cross-site SEO/live verification. Fix confirmed issues and rerun relevant tests after each group.
