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

## Phase 1B — Homepage, catalog and calculators (2026-12-03)
| ID | Scope | Severity | Finding and correction |
|---|---|---|---|
| B01 | Six calculators | Medium | Dynamic results and validation could lose localization on recalculation. Translate at creation and on every update, including copied text. |
| B02 | Currency panel | Medium | Failed initial FX fetch had no explicit recovery action. Add retry for failed requests; preserve original USD/Robux results and label cached rates on refresh failure. |
| B03 | Calculator layout | Low | Currency selector, actions and related links lacked consistent narrow-screen treatment. Align panels and actions, improve focus and compact layout. |
| B04 | Tool catalog | Low | Category buttons lacked matching result counts and reset remained enabled at default. Add live local counts, empty state and improved mobile controls. |
| B05 | Homepage | Low | Refine hero, tool card hierarchy and mobile spacing; respect reduced motion. |
| B06 | Statistics | Medium | Dynamic labels/notes lacked localization and absent daily counter data could appear as zero. Translate messages and preserve unknown values. |
| B07 | Calculator directory | Low | Unused calculator UI script and stale CSS version. Remove the unused import and align styles. |

Verification: static catalog test checks 36 entries, existing destinations, tab identifiers and icons. Browser audit workflow exercises local HTML using mocked API responses, four viewport widths, dark/light themes and EN/UK/RU calculator recalculation; it saves screenshots. Real production FX and live page access remain unverified: direct web access could not open the URLs. No claim of visual review of screenshots or real service load. Phase 1A post-merge Validate, Website Audit, Worker deploy and IndexNow completed successfully (47120504550, 47120504795, 47120504797, 47120504668).
