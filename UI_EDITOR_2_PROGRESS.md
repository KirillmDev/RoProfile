# RoProfile UI Editor 2.0 progress

The source specification is the attached RoProfile-UI-Editor-2.0-Complete-Prompt(1).txt. The attached RoProfile UI Editor Workspace image is the design reference. The development branch is feat/ui-editor-2-workspace. Keep the public editor on the established release until the new scope passes acceptance.

## Checked development batches

| Area | Checked implementation |
| --- | --- |
| Workspace | Three-panel layout, panel collapse and resize, menu bar, footer status, project switching, fit and zoom, fullscreen and editor keyboard shortcuts. |
| Explorer | ScreenGui root, object tree and search, collapse, branch reorder and reparent, Ctrl/Shift selection, branch clipboard, context menu, temporary hide/lock, existing branch file workflows. |
| Inspector | Conditional sections, legacy fields, CanvasGroup, TextBox placeholder, activity, borders, stroke transparency, FontFace and three-stop gradient. |
| Scale | Position and size separately in Scale/Offset, object or branch scope, TextScaled, explicit viewport dimensions. |
| Color | Modal SV/Hue picker, HEX/RGB/HSV, live preview, original/current, copy/paste/reset, optional eyedropper, cancel and a single undo operation per apply. Presets, recent colors and derived project colors. |
| Templates | Six built-ins and twelve local templates. Branch insertion remaps IDs. Local save and deletion. Existing .rpui branch exchange. |
| Files | .rpui v2 with v1 migration and hierarchy/field validation. Generated .luau reopens from a validated data header that matches the source. Scripts are never evaluated. |
| Fonts | 40 manifest families, 29 local preview families loaded on demand, weight/style export and fallback. The existing font binaries and licenses remain in place. |

Tests in this batch: 54 static tests, targeted Chromium workbench and feature flow, Chromium offline audit, localized release generation. The full-site browser suite had previously stopped before editor coverage at its independent footer service-status fixture. Native Roblox Studio checks are pending.

## Additional verified work

- Gradient keypoint timelines with separate color and transparency sequences, draggable stops, exact numeric editing, reversal, offsets and a stroke target. Project palettes and favorites share the main picker. Project version 3 loads older .rpui versions.
- All 16 built-in templates now include categories and visual thumbnails. Local templates can be imported and exported independently.
- Scale conversion supports the entire project. Aspect ratio, element-size and text-size constraints export as Roblox instances. The diagnostic checks report viewport overflow and fixed-text issues at four viewport presets.
- Canvas has eight resize handles, rotation, preview mode, multi-object movement and drag coordinates. Inspector has localized/API-name search, Basic/All, reset and value clipboard, and editing selected common fields with mixed-value indicators.
- Static suite: 58 passing. Targeted Chromium and PWA tests exercise the editor paths. Browser rendering of constraints, text and gradients is approximate; Roblox Studio validation remains open.

## Roblox interchange and editing checkpoint

- Added browser-side RBXMX import/export for the supported GUI subtree, typed allowlisted properties, and existing corner, stroke, gradient and size constraints. Unsupported classes are reported, script source is never evaluated, and external declarations are rejected. Export produces a ScreenGui with referents. Import reads supported descendants from ScreenGui roots and does not preserve root settings or arbitrary Roblox properties.
- Added branch-only Luau download, version 4 project files and migration from versions 1–3. Legacy RoProfile Luau files restore validated embedded data and current generated Luau also checks the generated body.
- Explorer exposes existing virtual modifier instances as children that focus their corresponding property. Added CanvasGroup properties, TextBox behavior, image tint and scale configuration, GuiObject ordering and selection fields, and ViewportFrame/VideoFrame placeholders. CanvasGroup opacity is approximated. Real media, image rendering behavior, group color compositing and native Studio parity remain open.
- Canvas now offers snap guides against sibling and viewport edges/centers, an Alt bypass, optional rulers, and alignment of unrotated siblings. Drag targets are collected at gesture start and matching runs against cached screen-space anchors. There is no hard frame-rate claim.
- Compared real Chromium screenshots at 1920×1080 and 1366×768 with the concept. Compact icon controls keep the toolbar on a single row, search precedes the Explorer tree, and Properties filters share a row. The project demo and Inspector content still differ from the concept.
- Verified targeted Chromium flows, including RBXMX model interchange, unsupported script handling, rulers/preview and Russian/Ukrainian labels. Static and offline audits ran locally. Native Studio import, performance under representative real projects, and full site end-to-end acceptance are outstanding.

## Compact workspace and modal tools

- Explorer uses compact tree rows with indentation and a header insertion button. The same dialog opens from Insert and the tree context menu.
- Properties uses name/value rows with compact color, checkbox and category controls. Font Picker supports search and a local-font sample. Color Picker has a hue track and more compact actions. Gradient controls wrap in the inspector.
- Toolbar uses grouped icon actions with keyboard-visible tooltips and active states. Shortcuts are in Help. Canvas Fit fills more of the available viewport. Added equal-gap distribution for unrotated siblings.
- Captured Properties, Font Picker, Color Picker and Gradient Editor in Chromium at 1920×1080 and 1366×768 and compared with the concept. Static checks, editor flow and offline tests passed.
- Native Roblox Studio parity, ScreenGui properties, layout components and the acceptance checklist below are still open. The public release was not changed.

## Font, color, layout and ScreenGui checkpoint

- Font Picker renders rows with the local family as they enter view, tracks favorites and recent selections, and filters browser-preview families and Roblox Export Only families. A Chromium decoding check loaded the preferred local file for each of the 29 available families. Export-only entries retain their Roblox data.
- Desktop Color Picker opens beside the inspector without a backdrop. It shows preset, favorite, project and recent palettes. Narrow and touch viewports retain the modal. The gradient editor supports Ocean, Sunset, Aurora and Fade presets using the existing draggable sequences.
- Position and Size each own their complete UDim2 inputs. Added four canvas tool states and denser modifier guide lines.
- The ScreenGui root opens seven settings. Project, Luau and RBXMX exchange preserve these settings. Disabled ScreenGui hides the preview while keeping objects editable. Device safe area and full engine sort behavior are still export settings, without complete simulation.
- Added simple horizontal and vertical UIListLayout with offset gap and LayoutOrder sorting. The preview computes child positions, and the inspector explains why manual Position input is disabled. Layout options such as wrapping, flex and alignment and the requested grid/table/page classes are still pending.
- Verified 60 static tests, targeted Chromium flows, local font decoding, fullscreen visual checks and offline installation. Roblox Studio validation is still pending. No production publication.

## Layout components and Studio test model

- Shared layout schema validates and serializes UIListLayout, UIGridLayout, UITableLayout and UIPageLayout to .rpui v6, Luau and RBXMX. Older projects retain the legacy list configuration.
- Inspector includes sorting, direction, alignment, UDim/UDim2 spacing and cell size, List wrapping and flex, Grid corners and limits, Table axis and fill options, and Page animation/input settings and a local page selector. One layout is supported per container.
- Canvas previews list lines and gaps, grid cells, table tracks and a selected page. Browser layout is approximate. Real Page transitions, flex modifiers per child, and unusual nested/safe-area cases remain for native comparison.
- Provided RoProfile-Layout-Test.rbxmx with all four layouts, FontFace, labels, input, buttons, an image placeholder, gradient sequences, outlines and size/aspect constraints. Verified browser import/export/import and GUI editing of Grid and Page controls. 61 static tests passed. Roblox Studio verification remains open.
- Remaining layout work: UIPadding, UIScale and UIFlexItem; advanced Page easing, layout-aware manipulation and responsive conversions; comparison against Studio for flex shrink/stretch, table track sizing and grid edge cases. The rest of the acceptance checklist remains open. No production publication.

## Studio comparison and spacing modifiers

- The user imported the original RoProfile-Layout-Test.rbxmx in Studio. Captured the same model in Chromium at the estimated 1270×830 Studio viewport, at one output pixel per logical unit, excluding Studio chrome. The fixture uses unscaled positions. Relative to viewport origin, the headers are at (12,12), (390,12), (12,210), (390,210), and panels are 350×140. List advances by 125 px, Grid reverses visual order with 104×50 cells and 8 px gaps, and Page shows its first item. The 48×48 aspect-ratio sample matches. No extra safe-area offset was evident in this particular Studio screenshot.
- The local FontFace renders in Chromium. Default Roblox text and TextScaled still differ in glyph size and shape. Browser corner rounding is visually close, but strokes clip slightly differently and the first item in each panel has a substantially stronger gradient in Chromium. Native table renders three columns by two rows and Chromium two columns by three rows for this import. Before changing the table algorithm, verify Studio's effective MajorAxis / FillDirection / FillEmptySpace values and test both axes independently.
- Fixed the exported fixture's newline-only TextBox text on XML import and hid the missing-image caption in canvas Preview. Added offset-only UIPadding and UIScale to the inspector, model, RPUI migration, Luau and RBXMX. Browser padding affects child/layout space and UIScale scales the subtree visually; coordinate manipulation and native parity under nesting need additional work. Percentage padding and UIFlexItem remain pending.
- 62 static tests and targeted Chromium import/re-export plus a real screenshot passed. No new global audit or production release.

## Quality fixes checkpoint

- Fixed the shared dropdown popup host when its originating select is inside the browser fullscreen element. Closing on fullscreen transitions prevents stale popovers. Real Chromium clicks selected Phone, Tablet and Desktop in fullscreen and Phone after exit, without changing the generated project.
- Explorer drop targets use the whole row, with distinct edge/inside feedback, delayed expansion and edge scrolling. Selected branches move together, overlapping selections collapse to their outer roots, invalid cycles are rejected and ZIndex/LayoutOrder are preserved. Position is compensated only for ordinary unrotated, unscaled containers without padding or scrolling. Chromium verified three actual reparenting gestures (TextLabel, TextButton, Frame). Expand/Collapse commands and double-click rename were added.
- Responsive Toolkit now opens from the toolbar and has nine anchor presets, a position-preserving option and centering. Fixed Offset remains tied to its offset when resolution changes; centering uses Position Scale and AnchorPoint together.
- Open for this quality iteration: comprehensive fullscreen dropdown and panel matrix, multi-drag/undo and responsive geometry regression matrix, modern device presets and comparison, advanced Inspector, unified draggable panels, toolbar/menus/icons and shortcuts, rendering parity, mobile/theme/language/large-project checks and the new screenshot set. Previous original brief remains applicable. No production release.

## Responsive and workspace interaction checkpoint

- Added center and fit commands, Laptop/Console presets and confirmation with eligible object counts for batch geometry conversion. Parent layouts are excluded from conversion. Before/after diffs, true device comparison and nested UIScale/UIPadding parity remain open.
- Shared draggable desktop panel behavior now serves Insert, Font Picker, shortcut help and ScreenGui settings, with persisted positions and viewport clamping. Unifying Color Picker, Gradient, Templates, diagnostics and Responsive Toolkit remains open.
- Inspector has sticky object/class/search, Modified and Favorites filters and pin/unpin. Added keyboard tool switching, Select All, Cut, Export Project and Fit Canvas. New original Select and Move icons and compact fullscreen control reduce ambiguity and toolbar wrapping. Complete shortcut, menu and icon requirements remain open.
- Chromium verified fullscreen device selection, actual Font Picker option selection, pointer dragging and Escape, responsive centering and Undo, and the earlier three nesting gestures. Captured both desktop sizes. Full fullscreen interaction matrix and Roblox Studio rendering comparison remain pending. No production release.

## Responsive comparison and floating tools

- Responsive Toolkit is independent of Properties. Anchor presets show the selected anchor, and conversions open a before/after review with an explicit apply action, skipped layout-managed object count, stale-preview protection and Undo.
- Device comparison renders the same project using the canvas renderer at current, phone and tablet resolutions. Color Picker and the optional floating Gradient Editor reuse workspace panel positioning. Grid/snap toggles now use compact toolbar buttons, and the grid-size input lives in Grid Settings. Added a Pan mode and Space + drag when the stage has focus.
- Targeted Chromium checks cover fullscreen device switching, font panel/Dropdown, comparison without model mutation, conversion and Undo, and opening the Color Picker from the floating Gradient Editor and applying a stop color. Captured 1366×768 and 1920×1080. No public deployment.
- Still open: full desktop/mobile and fullscreen matrix, all remaining tool panels, Inspector and menu polishing, rendering and RBXMX parity in Roblox Studio, nested conversions, percentage padding and UIFlexItem. Browser comparison shares the renderer and therefore shares its known Roblox differences.

## Mixed padding, flex items, and device choices

- Project v8 adds mixed Scale/Offset UIPadding on all four sides and UIFlexItem mode, ratios and alignment. RPUI, Luau and RBXMX carry the values. UIListLayout uses item flex weights and alignment. Browser approximation still needs native tests for flex with constraints and wrapping.
- Parent size calculations resolve nested padding. The canvas retains its rendered geometry for handles and pointer deltas, accounting for ancestor UIScale and padded coordinates. Combined scale/rotation/constraint cases still need native fixtures and interaction regressions.
- TextScaled uses browser font metrics and line fitting instead of character count. Exact Roblox line breaking, font metrics, AutomaticSize, Table orientation, gradients and UIStroke remain open.
- Device comparison has two selectable real logical presets, alongside the current viewport. It flags root objects outside the viewport using axis-aligned bounds. Nested clipping and safe-area diagnostics are pending.
- 63 static tests and targeted fullscreen Chromium checks passed, including device selection and RPUI/Luau and browser RBXMX modifier regression coverage. No production release. The full fullscreen interaction matrix, Properties/menu/icon work and remaining floating tools are open.

## Automatic sizing, rendering bounds, and menu navigation

- RPUI v9 adds AutomaticSize and UIStroke.Enabled, retaining import support for earlier versions. Both properties round-trip through browser RBXMX and export to Luau.
- AutomaticSize preview estimates bounds of direct children and layout boxes, or measures non-TextScaled text. Explicit size, supported constraints and padding contribute to the result. Roblox-specific text metrics, nested scale-dependent sizing and flex/AutomaticSize parity remain open.
- Table tracks now respect applicable per-cell size limits; the original observed 3×2 vs 2×3 orientation difference remains open. Gradient offset now accounts for the actual rectangle dimensions and angle; exact Roblox compositing and stroke clipping still need comparison against Studio.
- Menus support keyboard traversal and Escape. Added distinct snap and responsive icons. Full menu/Properties polishing and remaining floating panels are open.
- 65 static tests, targeted Chromium AutomaticSize, RBXMX, menu and fullscreen checks, and PWA passed. No new screenshot set or production release.

## Workspace polish and stroke clipping

- Templates now open independently through the shared floating panel mechanism. Desktop panels can remain open together and raise on interaction; mobile retains modal behavior.
- Properties name/value column width is adjustable and persistent. Inapplicable fields no longer keep unrelated categories visible in filtered results. Menus display existing shortcuts, retain clean accessible names, and ignore Alt combinations in the editor shortcut handler. Added a Templates icon.
- ClipDescendants clips the child layer separately from its parent drawing, so a gradient border stroke can extend outside its own GuiObject while respecting ancestor clipping. Existing rotated clipping limitation remains. Native stroke and gradient parity and the observed UITableLayout axis discrepancy remain open.
- Verified 65 static tests, focused Chromium fullscreen interactions including Templates and Inspector width, and the Chromium offline audit. The full acceptance matrix and a release candidate remain pending. No production publication.

## Rendering comparison and local test build

- Reopened the original RBXMX in Chromium at 1270×830. List, Grid and Page keep the same layout geometry. Table now places the six cells in the same 3×2 order as the supplied Studio screenshot. The 100 px column widths and 107 px advance match. Each filled row track is 67 px, with a 6 px gap. The browser still clamps constrained blue cells to 60 px, which leaves more visible vertical space than in the supplied screenshot. Vertical RowMajor and explicit ColumnMajor have regression coverage in the browser model. Other contradictory axis/direction combinations need Studio fixtures.
- Preview gradients use the line through the element's center and compensate for the expanded stroke box. RBXMX sequence serialization writes a trailing separator as in the Roblox XML format examples. Native import needs a fresh check to determine whether the separator explains the flat fills in the supplied screenshot. TextScaled and AutomaticSize now use font line metrics; ordinary SourceSans fallback, font width, gradient intensity and exact outlines still differ from the native screenshot.
- AutomaticSize accounts for a direct child's UIScale and anchor in its measured extents, and unwrapped text no longer increases an automatic height. Intermediate nested scale/wrap/rotation and flex behavior still need native verification.
- Properties search opens enclosing groups as well as the first matching subsection. Desktop menus fit available viewport space and panels are clamped after fullscreen changes. Toolbar resize, rotate and pan have distinct local icons.
- Verification: 66 static tests, Chromium offline audit and targeted Chromium controls passed. Targeted checks included fullscreen device clicks, reparenting TextLabel/TextButton/Frame, the gradient color picker, and RBXMX sequence round-tripping. The full release acceptance matrix remains open.
- The full Chromium audit caught a real grid/snapping regression: detached checkboxes did not dispatch change events. Toolbar and View commands now share an explicit toggle. A targeted Chromium test verified actual grid rendering and persistence after reload with the fix. The next full Chromium run passed the grid regression and reached Luau download, where the open Responsive UI Toolkit covered the footer button. The audit now closes that movable panel before proceeding to download. A clean end-to-end rerun is still pending.
- Local launch from the repository root: `py -m http.server 8080 --directory docs` on Windows, then open `http://localhost:8080/studio/ui-editor/`. Import the existing test RBXMX using File and choose Custom at 1270×830 to compare geometry. No production publication.

## Properties divider and Studio compatibility fixture

- Replaced the width slider with an accessible drag separator with Arrow Left/Right and Home/End support. The stored width remains compatible. Property values retain a minimum column width and compact HEX labels stay on one line.
- Floating panels use the area between the toolbar and footer. New panels choose among right, left and center placements to minimize overlap with open panels. Saved positions are clamped to the current work area.
- Added [one Studio model](scripts/fixtures/RoProfile-Studio-Compatibility.rbxmx) and [a Russian verification checklist](scripts/fixtures/ROBLOX_STUDIO_CHECKLIST.md). The model includes the original layout cases and new mixed padding, nested scale, flex, wrapped text, anchoring and independent stroke gradient cases. Validated all 116 XML referents are unique and the import logic accepts all 34 GUI objects with zero omissions using a Node XML adapter.
- 66 static tests passed. The Chromium runtime in the restored executor is missing its binary and the Playwright download is blocked. Browser layout, pointer interaction, offline cache v33 and the native Studio checklist still require execution. Browser assertions for the divider and floating panel bounds are in the audit. No production publication.

## Studio screenshot comparison and Responsive fixtures

- Studio screenshots confirm native gradients on fills and strokes after sequence serialization was corrected. Desktop shows table cells at approximately 100×67 with 107 px horizontal and 73 px vertical strides. Some browser cells still honor a 60 px cap while Studio visually fills the track. Do not remove the cap globally without isolating Roblox's constraint behavior. Mobile landscape visibly clips the lower fixed-offset sections and shifts the content origin relative to the device frame.
- UIListLayout now assigns occupied width/height after child UIScale when wrapping, spacing and measuring flex basis. Weighted distribution operates in rendered units, then converts the result back to local units before the existing subtree transform. The screenshot-derived regression predicts approximately 122 and 205 px for the two flex children at the supplied desktop size.
- Responsive conversion uses the actual parent dimensions recorded by Canvas, including preview layout and AutomaticSize, and falls back to model dimensions where Canvas has no geometry. The new Offset and Adapted fixtures use the same scaleNode conversion as the toolkit. The generator verified identical bounds within .001 px at 1280×720 and tested containment at four additional resolutions. Browser UI and Studio playback of the new pair remain unverified.
- 67 static tests pass. Chromium launcher still has no executable payload in this environment. Native ScreenInsets, exact TextScaled and font metrics, remaining inspector and workspace acceptance, and full browser/offline checks are open. Image Assets and Toolbox remain sequenced after the main editor under the user's priority. No main merge or deployment.

## Responsive Studio confirmation and diagnostics

- User verified both exported Responsive Dashboard RBXMX files in native Roblox Studio at 1270×830 and in landscape iPhone 17 Pro emulation at 874×401. Both are visible on desktop. On the emulated phone the fixed dashboard is fully offscreen and the adapted dashboard is visible with its child arrangement preserved. This confirms export/import and basic Offset-to-Scale for this anchored, padded example. The fixture used ScreenInsets=None and ClipToDeviceSafeArea=false, so it does not validate inset behavior, proportion locking, minimum touch targets or all conversion modes.
- Responsive diagnostics now renders the actual preview at four logical sizes, measures nested transformed bounds, skips hidden content and avoids reporting scrolling descendants as viewport overflow. It flags TextButton, ImageButton and TextBox dimensions below the editor's 44 px advisory threshold, text below 12 px, and measured text overflow. These checks never alter the project. Device comparison includes the observed 874×401 size. Aspect constraints capture actual rendered local dimensions where available.
- Safe-area geometry and clipping still require implementation and native verification with insets enabled. The browser diagnostics and offline cache v35 require a working Chromium environment. 67 static tests pass. Image Assets and Toolbox remain behind main editor acceptance. No production deployment.

## Full acceptance work still open

- Workspace: match the approved concept more closely at desktop resolutions, including panel arrangement, compact icon toolbar, contextual menus and bottom status. Add panel dragging/rearrangement if needed by the reference and check overflow, fullscreen exit, mobile touch alternatives and narrow layouts. Check all modes in light/dark and each locale.
- Explorer: finish multi-object transforms beyond movement and duplicate/context actions where appropriate, keyboard tree navigation and richer drop feedback. Offer visible root-level insert/reuse controls and represent explicit UI constraint/layout/modifier instances. Make selection, lock and preview visibility behavior coherent across tree, Canvas and Properties.
- Object model: complete all requested GUI controls and supported modifiers/layouts/constraints. Validate class/parent combinations and singleton modifiers, accurately implement supported behavior, provide clear limitations where Roblox engine simulation is unavailable and link the fields to export and imports. Preserve compatibility for existing projects and branch files.
- Canvas: multi-selection resize/rotation, persistent custom guides, snapping during resize, and distribution, send forward/backward, richer device presets/safe-area overlays and state previews. Improve drag performance through targeted geometry updates instead of recreating the entire stage. Verify nested rotated and scaled geometry.
- Properties: complete the centralized class schema behind the searchable categorized inspector with true Roblox types and enum controls. Cover mixed values for multi-selection, resets/defaults, units/validation, extra typography, images, scrolling, constraints and layouts. Implement responsive text and check engine parity in Studio.
- Scale Toolkit: add richer constraint options, conversion before/after details and device/safe-area testing. Check conversions at each preset, nested and mixed units including edge cases and precision, and verify Luau in Roblox Studio.
- Project/file workflows: verify download → Studio execution using a LocalScript, extend and verify .rbxmx import/export in Roblox Studio, broaden typed allowlists and diagnostics, add safe subset parsing for external Luau only where practical. Add backup/recovery/version errors and confirm compatibility across versions, project limits and branches. Never evaluate imported scripts.
- Templates: complete Basic Button, Icon Button, Notification, Modal Dialog, Main Menu, Settings Panel, Shop Item, Inventory Slot, Progress Bar, Health Bar, Sidebar, Tab Bar, Search Field, Dropdown, Toggle and Admin Panel. Verify each template in Roblox Studio and improve miniature rendering of nested styled content. Preserve modifiers, gradients and fonts.
- FontFace: expose license/source details where useful, validate custom Roblox font IDs/source types without importing arbitrary URLs, expand reliable weight/style matching and confirm visual comparison, fallback and persistence. Verify Unicode, export-only and offline behavior; no new font download is required.
- Color/gradient: link picker alpha to applicable Transparency fields, add Canvas eyedropper fallback and gradient presets, and complete keyboard/touch checks. Current sequence support allows up to 12 points per channel at hundredth precision. Verify one undo per gesture, import/export validation and layered appearance.
- Release: run full browser and static suites, PWA and three locales, do visual comparison on 1920×1080 and 1366×768 and check mobile. Verify actual Studio imports/LocalScript output, document supported/approximate behavior, update changelog and publish verified scope.

Use the original brief for exact expectations. This checklist records remaining work without removing requirements.

## Responsive anchor and conversion review follow-up

- Anchor changes now use the measured local canvas size when available and compensate for the preview transform origin under UIScale and rotation. Conversion review rejects changes to ScreenGui settings made after the preview was created.
- Committed in 1802a7d. Browser and native regressions are not yet run for this change. Safe inset geometry and clipping remain open, as do the remaining acceptance requirements and Image Assets/Toolbox. No main merge or production deployment.

## Safe Insets preview

- Continued from c79503b, preserving the anchor compensation and ScreenGui conversion-review invalidation in 1802a7d. Canvas, device comparison and responsive diagnostics now use ScreenInsets as the root coordinate basis, and Toolkit fallback conversions use that same basis. Preview uses a separate device clip when requested; None preserves the full viewport.
- Preview inset values are explicitly estimates, including the 874×401 landscape profile and top bar. Runtime top-bar controls, exact native cutout geometry, and FullscreenExtension still need Studio comparison. No project format or export setting was changed.
- 68 static tests pass, including region regression and previous responsive checks. Chromium launcher still lacks its binary. Browser visual, pointer and offline cache v36 tests and native Studio validation remain open.
- Asset integration research: Creator Hub documents a beta Creator Store search endpoint with anonymous access and an authenticated Open Cloud asset-delivery route. Actual anonymous search responses, asset permission and browser image delivery are unverified. No Toolbox, image proxy or catalog was enabled in this editor batch. No main merge or production publication.

## Image Assets and Toolbox: thumbnail and ID workflows

- Image inspector accepts numeric IDs and rbxassetid URIs. Added a shared floating Toolbox for ID preview, opening the Creator Store entry and applying a verified Image ID to the selection or inserting ImageLabel/ImageButton. Existing RPUI, Luau and RBXMX export retain the authored numeric ID.
- Canvas requests approximate thumbnails through the existing bounded asset-thumbnails endpoint. Requests are batched, deduplicated and credential-free. Failed requests show an explicit unavailable state. Store links may preview the listing ID but require a verified Image ID for export. No arithmetic Decal-to-Image mapping.
- Live requests to Roblox thumbnails, asset delivery, Creator Store details and the RoProfile thumbnail endpoint timed out from this executor. No usable response bodies, CORS headers or resolver contract were obtained. Creator Store search, upstream Image ID resolution, original image rendering, sprite/nine-slice/tile support, local catalog, favorites/recent and drag-to-canvas remain open.
- Added native Safe Insets scenarios to the Studio checklist. 69 static tests pass, including typed thumbnail response validation and request batching. Browser and native checks remain open. No deployment.

## Consolidated acceptance build

- Added image texture properties to Properties, RPUI, Luau and RBXMX. Default properties are omitted from Luau to preserve exact-source reopening of older generated scripts. Thumbnail display remains approximate.
- Added the empty RoProfile Assets JSON catalog and a TXT importer that keeps listing IDs distinct from verified Image IDs. Toolbox now includes catalog filtering, Favorites, Recent, ID copy, and draft drag-to-canvas for known Image IDs.
- Added an unpublished, admission-limited Worker route for Creator Store Decal search using Roblox's documented beta POST endpoint. Includes a fixed zero price cap, sort, verified creator filter and next-page token. The Worker contract is mock-tested. Live availability and Decal texture resolution remain open. No user cookies or proxy for arbitrary URLs.
- The [acceptance guide](UI_EDITOR_2_RC_TEST.md) lists implemented, unverified, unfinished and blocked items. Production remains unchanged.

## Live Creator Store and image preview

- Resumed from f7f9251. Anonymous POST returned HTTP 403 with an XSRF error. The official GET contract returned HTTP 200. The Worker verifies the Decal type and zero price, consumes the explicit textureId, and keeps the listing URL intact. Live Relevance, Trending, UpdatedTime, verified creators and cursor pagination returned results.
- The browser uses the confirmed Image ID for apply, insert and drag. Listing-only results remain previewable. Toolbox groups search and insertion controls, displays status and image IDs, and aborts superseded searches. Canvas applies per-channel tint to the PNG thumbnail. Explorer can move focus via Ctrl+Up/Down and Home/End while keeping the existing nudge shortcuts. Resize uses sibling and viewport guides on unrotated objects without automatic size or aspect/size constraints.
- The local preview launcher serves both static files and the two image routes from loopback using the Worker handler and a local admission limiter. Chromium decoded real Roblox PNGs from the CDN and verified ImageLabel insertion, Canvas thumbnail and tint. Toolbox was checked at 1366, 1920 and 390 px. Asset Delivery returned 401 for the tested original.
- Exact sprite, Tile and 9-slice preview, native Studio acceptance, the broader editor acceptance list above, and catalog content remain open. The public site and Worker were not deployed.
- Verification: 71 static tests, 136 Worker tests, full Chromium smoke with mocked APIs, real Chromium offline pack and locale release generation passed. The live Creator Store check was separate from the mocked suite.

## Professional Workspace overhaul

- Resumed the unpublished editor from 9392137. Added an in-page Launch Workspace mode, independent of browser fullscreen, and retained the localized tool entry page. The dock has independent panel scroll, resizable sides, hide/show controls and a mobile canvas-first layout.
- Added local Editor Settings for appearance, text and icon sizes, toolbar labels, panel widths and placement, hierarchy, canvas grid/snap/zoom, context menus and preview thumbnails. Settings are separate from ScreenGui and site preferences. Workspace reset clears saved pane geometry. Shortcut reference shares the editor help.
- Rebuilt Explorer presentation around a virtual StarterGui and ScreenGui, using one depth calculation for objects and virtual modifiers. Drag and drop preserves the identity of the source and destination, supports before/inside/after and root-level drops, and uses visible drop states and a ghost. Native browser gestures verified sibling and nested destinations, a branch carrying its child, multiple selections, undo and redo, and emitted Luau Parent assignments.
- Added one floating panel header, reset menu and close control to the existing editors. Eligible tools resize, and desktop positions and sizes can persist. Insert Object now has searchable class cards, and Object Templates has grouped visual thumbnails with existing local save, import and export. Template cards can be dragged into the Canvas. Properties keeps mixed values, Favorites and Modified. Canvas adds marquee selection in Select mode and scoped context menus. Menu commands share compact row styling with keyboard navigation and an alignment submenu.
- Chromium visual and interaction smoke covered six viewport sizes (1920×1080, 1366×768, 1280×720, 768×1024, 390×844 and 360×800), light and dark, EN/RU/UK settings, panel and library interactions, and real fullscreen. The targeted test is scripts/audit-editor-workspace.mjs. Static and offline checks and the locale build passed. The test pages use fixture projects and do not call the public Worker.
- Still open for full acceptance: native Studio round-trip and exact original texture preview, group resize and rotation, exhaustive property/mixed-value and floating window combinations, and final review against the user's screenshots. Keep the site and public Worker unpublished while the branch is reviewed.

## Roblox component objects and live interactions

- The working editor migrates embedded GUI effects into stable named child objects. It creates all 13 supported modifier and layout classes through Insert Object. Class-specific Properties, branch clipboard, add-child actions, drag and drop, selection, deletion and Undo/Redo operate on the same tree. New Frame objects are plain by default. Canvas derives its visual effects from the component tree, including a UIGradient parented to UIStroke. Explicit siblings can coexist, and visible UIStroke instances are painted in ZIndex order.
- RPUI v10 stores explicit component nodes. Legacy RPUI and local storage retain active effects on migration, and legacy RoProfile Luau keeps its existing source validation. RBXMX and Luau retain component names and the nested hierarchy. Root padding/layout and existing responsive tools use the projected GUI geometry. Native renderer fidelity for complex layout and non-default constraint modes still requires Studio comparison.
- Added animation-frame inspector updates during pointer transforms, Escape cancellation, one history entry on commit, live add/subtract marquee, physical-key shortcuts, scoped workspace context menus, top-layer Explorer help, and grid presets in a compact popover. Group rotation applies to unlocked siblings in an unrotated parent. Group resize previews and commits for eligible unrotated siblings without size constraints or AutomaticSize. Parent and child never receive the same group delta.
- Verified 72 static tests, Chromium Shop authoring, migration, component nesting and moving with Undo/Redo, physical Ctrl shortcuts, live move and Escape cancellation, group resize/rotate, marquee preview, size presets, RPUI/RBXMX/Luau round-trip, and fullscreen context. The separate workspace suite passed its six viewport sizes, color/font/gradient tools, settings, templates and responsive panels. PWA and locale build passed. Native Studio, OS-level keyboard layout/IME, the legacy full-site browser audit, and exact texture rendering remain open. No release or Worker deployment.

## Public Beta release

- Explorer starts mouse marquee on blank tree space, including below the rows. It previews intersecting rows in either direction and keeps the rectangle in scroll coordinates. Ctrl/Shift and drag-and-drop remain separate. Beta projects use their own browser storage key and import the previous projects on first open, retaining the prior browser data for rollback.
- Added release status, direct GitHub Issues feedback, editor documentation, Studio library and site-search entry, and an actual Chromium workspace capture on the homepage. The existing /studio/ui-editor/ path and locale alternates remain the release URLs. The single-element UI Preview remains separate.
- Release qualification includes the two editor Chromium suites, broad website browser smoke, static and offline checks, localized generation, and Worker tests. Browser preview limitations: Studio is required for exact text metrics, complex layout and Safe Insets validation. Original image-dependent sprite, Tile and 9-slice preview stays open.
- Production state and IndexNow receipts must be checked against Actions after merging. The rollback reference is based on the previous main commit.

## Public Beta interface polish

- Gradient Editor uses the existing Roblox sequence schema with independent color and transparency tracks, direct stop controls, a rendered preview, preset cards, rotation/offset, contextual sequence operations and one save per completed pointer gesture. Properties spacing and workspace context-menu routing were tightened.
- Local Chromium verified sequence input, gradient editing under UIStroke, Color Picker, dragging, transparency point insertion, contextual isolation, rotation Undo/Redo, export and project compatibility. Workspace checks covered six viewport sizes. Live Roblox Studio parity remains open.
- The public Creator Store endpoint returned HTTP 503 while the Roblox endpoint returned HTTP 200 from the test environment. The Worker records the upstream HTTP status or exception type, duration, attempt and unexpected payload shape. Redirects stay disabled. Cloudflare production logs are required to confirm the failure category if search still fails.

## Toolbar 2.0

- Classic is the default with labels under icons. Compact preserves an icon-only strip, Large increases type and icon size. Previous toolbar-label values migrate to Classic. Mode and existing scale/density settings stay in local workspace preferences.
- Commands keep their original handlers and are grouped by task. A width-aware More tools popover moves existing command groups without duplicating handlers or state. Tooltip text includes the command, its purpose, and a shortcut when available.
- Chromium coverage checks six viewport sizes, mode switching and persistence, reset, overflow bounds and its Toolbox and Responsive UI Toolkit commands, tooltips, and project and keyboard regressions. Native Roblox Studio parity remains open.

## UI hotfix
Gradient handles use independent positioning with space for both endpoints. Shared floating controls and compact icon buttons use square footprints. The Chromium regression compares marker bounds across pointer states, drags color and transparency points, and checks floating header alignment across scale and density settings.

## Rendering accuracy review build
- Browser text fitting now uses the padded text area, with Roblox-style implicit wrapping for TextScaled and a shared logical measurement for fixed size, scaled text, automatic sizing and diagnostics. Static font variants are selected by weight within the available style. Browser glyph metrics and line breaks remain approximate.
- Responsive UI Check now includes the current logical resolution and flags measured text overflow, limited height, small interactive controls, and potential overlaps among visible sibling text and interactive controls. Bounding-box overlap is advisory.
- Nova screenshots show different viewport ratios and a fixed three-column mobile arrangement. The source project and exact Studio viewport, ScreenGui and typography properties were unavailable. Verify matching desktop and phone logical dimensions, ScreenInsets, AbsoluteSize, TextBounds, TextFits, FontFace, and constraint values in Studio before any public release.

### Nova Supply Shop native comparison
Studio reports ScreenGui.AbsoluteSize 1270 × 830 and 401 × 778 with CoreUISafeInsets and Global ZIndexBehavior. The attached browser images show Desktop (800 × 450 outer) and Phone (390 × 720 outer), corresponding to 800 × 414 and 390 × 684 layout areas in this preview. For a like-for-like geometry comparison using the current 36 px preview model, use Custom viewport 1270 × 866 and 401 × 814 and keep the imported ScreenGui settings. These are browser test inputs, not physical device specifications. Compare relative to the start of the safe area. The user retested the Nova Supply Shop project with these matched browser viewport settings, without Responsive UI Toolkit conversion. Geometry, proportions, positioning, colors and gradients were visually close to Roblox Studio at both resolutions. The imported RBXMX rendered correctly in Studio. Small differences in rendered text size and font metrics remain open for future work. Native acceptance applies to this project and these two viewports.

## Project capacity review
The shared capacity configuration covers 500 GUI objects, 2,000 project instances, 5 MiB imports, and 20 local projects. Larger workspaces use IndexedDB once the workspace snapshot crosses the localStorage threshold or a synchronous write fails. The previous snapshot remains available. The editor batches high-frequency property painting and keeps Explorer rows on selection-only updates. Static fixtures exercise 50, 100, 250 and 500 GUI objects and verify RPUI and Luau round trips. The browser stress scenario imports 2,000 instances and verifies persistence, status counts and atomic rejection of an overflowing file.

## Workspace library candidate
- Registered one confirmed Kenney UI Pack manifest with 394 exact-case local SVG paths and unique supplied Roblox IDs. Roblox Studio asset permissions in unrelated experiences have not been verified.
- Added a separate library entry to Insert and the toolbar, with indexed packs, local previews, search and filters, favorites and recents. Saved GUI objects still use the Roblox Image ID. Added a separate Canvas selection outline and expanded pointer cancellation handling.
- Remaining acceptance includes broader visual review, offline pack image availability, full design system migration and edge cases for navigation and overlays.

### Workspace RC follow-up
- Extracted the shared button, icon-button and field constructors. Updated workspace surfaces, headings, inspector search, footer alignment, floating headers and asset previews while retaining existing menu styling.
- Added cursor-anchored zoom and independent view translation for middle-button and temporary pan. Pack assets can be dragged to the Canvas, with an eligible unrotated container used where coordinates can be resolved and root insertion otherwise.
- The catalog validator generates the exact offline list for registered package manifests, cover, license and SVGs. Browser regression now captures the Assets Library and Explorer/Properties, verifies cursor zoom and pan, and checks an SVG with networking disabled.

### Professional workspace refinement
- Inspector controls are outside the scrollable property rows. The Assets Library has a dedicated results scroller, an asset inspector, color family grouping with explicit manifest keys, automatic batch expansion and separate filter defaults. The supplied Roblox IDs are unchanged.
- Canvas View includes fit-to-selection, fit-all and reset commands. These change only the view.
- Remaining acceptance: full floating tool visual audit, exhaustive selection overlay and rotated-container drop checks, and direct comparison with the original project files.

### Final workspace review
- Nested pack drops map browser coordinates into the destination's local axes using combined rotation and scale, then account for padding. Layout-managed and scrolling containers retain the fallback policy. Drop targets highlight during a drag.
- Added regression coverage for transformed overlay geometry and drag event data on a nested CanvasGroup within a clipping parent. Original Nova and Upgrades project files are still unavailable.
- Shared field sizing, focus styling, scrollbar behavior and overflow guards apply across panels and tool dialogs. Multi-selection uses secondary dashed outlines.

### Final RC polish
- Added a dedicated pack-card layout and variant counts, shared floating window resize handles and maximize/restore, and a compact project header with persistence status. Solid contextual text strokes are composited behind the glyph fill, with distinct stroke and fill opacity. Export properties are untouched.
- Native verification fixture: scripts/fixtures/RoProfile-TextStroke-Comparison.rbxmx. Import it in Studio and use an 800 × 450 logical viewport with ScreenInsets=None. Check the three text classes at 12, 18, 24, 35 and the scaled 48 sample. Contextual gradient strokes and native antialiasing parity still require verification.

### Editor startup notices
- Help → What's New loads localized release notes from the offline catalog. The Workspace & Assets Library entry is a draft. At publication, synchronize the Changelog, set the actual release date and change the entry to published.
- A small coarse-pointer touch workspace receives the optional desktop recommendation. Workspace settings can reset the device preference. Automatic release notes wait for this notice to close and are skipped if editing starts.

### Workspace & Assets Library release
Publication approved on 2026-12-06. Release notes and Changelog use the same localized feature summaries. Open limitations include native text-stroke and gradient parity, third-party Roblox asset permissions, real-device mobile validation, and original Nova/Upgrades comparison for the new workspace.

### Post-release locale and startup review
- Editor strings and delayed release rendering use one immutable URL-derived locale. Previously the dialog header and asynchronously fetched content sampled the mutable document language at different times. A specific browser translation, cached script, or preferences event on the reported device has not been confirmed.
- Release ID and date retained. Release notes use localized UTC date formatting, a compact close control, history when multiple entries exist, and an offline workspace screenshot. Mobile chrome and notice were revised. Approximation labels are optional and supplied local previews omit them.
- Open: native Roblox stroke parity, full design-system migration, advanced Properties and Toolbar customization, and real-device acceptance of the new build.

## PR 63 checklist and customization

[UI_EDITOR_MASTER_CHECKLIST.md](UI_EDITOR_MASTER_CHECKLIST.md) tracks published and outstanding editor acceptance criteria by stable ID. The current batch adds draft layout controls for the toolbar and inspector, inspector density and type settings, Canvas overlay settings and a compact project rename dialog. Use the checklist for current verification limits and remaining implementation.

### PR 63 candidate acceptance

- Shared floating window changes cover the window command menu, Reset, accessible Maximize/Restore names and height limits. The 1366×768 visual pass includes Editor Settings, ScreenGui, Project Usage, Toolbox, Assets Library, templates, Responsive UI Toolkit, Device Comparison, Desktop Shortcuts, Font, Gradient, Color and Insert Object.
- Workspace guides are local, movable and relative to the canvas. They participate in object snapping while visible and are excluded from Roblox and project exports. Their pointer and keyboard workflows are covered by the workspace audit.
- The Master Checklist records the current API coverage and open browser work. Use the same Studio fixtures for native text, stroke, safe-area and scrolling comparisons.
