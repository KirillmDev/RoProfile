# UI Editor 2.0 master checklist

IDs are stable. Keep released and blocked items. A green workflow is evidence only for scenarios it exercises.

| ID | Requirement | Status | Implementation, evidence and limits |
|---|---|---|---|
| CORE-01 | Local projects, migration, branch files, templates, IndexedDB | Completed and tested | studio-editor.mjs, studio-editor-projects.mjs; Chromium components and workspace tests |
| CORE-02 | Capacity 500 GUI / 2,000 instances / 5 MiB / 20 projects | Completed and tested | studio-editor-core.mjs and audit-site; higher combined mobile load remains unmeasured |
| CORE-03 | RPUI, RBXMX and Luau round trip | Completed and tested | studio-editor-projects.mjs, studio-editor-rbxmx.mjs; Chromium component fixtures |
| EXP-01 | Explorer hierarchy, search, range and marquee selection, branch commands, keyboard, nesting and drag | Completed and tested | studio-editor.mjs; audit-editor-workspace.mjs |
| EXP-02 | Quick insert, tooltips, class icons and alignment | Partially implemented | studio-editor.mjs and CSS; full visual sweep remains |
| GUI-01 | Properties groups, search, favorites, modified and mixed values, reset and clipboard, column resize | Completed and tested | studio-editor.mjs; Chromium workspace/components |
| GUI-02 | Customize Properties reorder and visibility, persisted stable keys, draft Apply/Cancel | Implemented and tested | studio-editor-layout-settings.mjs; draft editor with stable keys; Chromium covers reset, Apply, Cancel, reload and cross-category moves |
| GUI-03 | Property category ordering, cross-category move, create/rename/delete custom categories, layout preview | Implemented but unverified | draft category preview and persisted layout; component schema rows and Gradient Editor launcher have independent per-class layouts; gradient stops stay in their own tool |
| GUI-04 | Inspector density, label width, types, hints and change highlights | Implemented and tested | Chromium covers property type display and density, with specialized scalar and Color3 rows |
| GUI-05 | Advanced/read-only visibility, persisted category expansion, number scrubbing and extended keyboard navigation | Partially implemented | Chromium exercises computed geometry, category persistence, Alt+arrow navigation and numeric scrubbing |
| API-01 | Interactable, Selectable, SelectionOrder, BorderMode, BorderSizePixel | Completed and tested | core and RBXMX codec; existing static and browser round trip coverage |
| API-02 | TextStrokeColor3/Transparency, RichText, LineHeight, MaxVisibleGraphemes, TextTruncate, TextDirection, AutoButtonColor | Partially implemented | TextStroke is approximate; MaxVisibleGraphemes is a browser preview; RichText has a safe subset preview and AutoButtonColor has browser hover/pressed feedback; native visual parity remains; LineHeight, TextTruncate and TextDirection now have browser approximations and format support |
| API-03 | NextSelectionUp/Down/Left/Right, AutomaticCanvasSize, CanvasSize, CanvasPosition, ScrollBarThickness, ScrollBarImageColor3/Transparency | Partially implemented | canvas size, position, automatic axes and scrollbar appearance added; selection references added in Properties, Preview, RPUI, Luau and RBXMX; native navigation and parity pending |
| API-04 | StrokeSizingMode, BorderStrokePosition, BorderOffset and full Roblox class capability audit | Partially implemented | stroke sizing, position and offsets added; native parity and broader class audit remain |
| BAR-01 | Classic, Compact, Large, shortcuts, groups and overflow | Completed and tested | audit-editor-workspace.mjs |
| BAR-02 | Drag commands, move across groups, visibility, live preview, apply/cancel and persistent stable keys | Implemented but unverified | studio-editor-layout-settings.mjs |
| BAR-03 | Group reorder and configurable separators | Completed and tested | Chromium workspace suite verifies keyboard reorder, separator change, Apply, reload and Reset. |
| VIEW-01 | Cursor zoom, pointer pan, fit/reset, focus, snap, rulers, marquee and object editing | Completed and tested | workspace and components Chromium regressions |
| VIEW-02 | Independent selection outline and transformed nested asset placement | Completed and tested | workspace Chromium geometry fixture; dispatched drag events |
| VIEW-03 | AnchorPoint marker, handles, guides and image labels settings | Implemented but unverified | studio-editor.mjs and CSS; pure Preview hides overlays |
| VIEW-04 | Distance indicators and object dimensions | Implemented but unverified | distances are measured between screen-space bounds relative to the parent; labels suppressed in pure Preview |
| WIN-01 | Shared window chrome, move, resize, maximize/restore/reset and bounds | Partially implemented | shared showPanel; 13 windows reviewed at 1366×768, full theme/locale matrix remains |
| UI-01 | Common design components, themes, density, contrast and every floating tool audit | Partially implemented | studio-editor-controls.mjs and CSS; specialized controls remain |
| UI-02 | Rename project and object with cancellation, unchanged and empty input, and no workspace shift | Partially implemented | shared dialog with Chromium coverage for Cancel, Escape, blank, unchanged and committed object names; verify new scenarios in CI |
| UI-03 | Context menus, native behavior on text inputs | Partially implemented | Canvas, tree and property menus; wide interaction audit remains |
| TOOL-01 | Color, gradients, fonts, templates, responsive toolkit, device compare, insert and usage tools | Completed and tested | workspace/component smoke and screenshots |
| ART-01 | Pack catalog, Kenney 394 IDs, case-sensitive files, license, filtering, variants, favorites/recent, inspector, insertion and offline | Completed and tested | editor-library manifests and validator; PWA test |
| ART-02 | External Roblox permissions, moderation status and exact appearance | Blocked | no moderation ID list or native third-party Studio test |
| REND-01 | Fixed/scaled text, safe insets, layout simulation and rendering round trips | Partially implemented | rendering regression and prior Nova acceptance; browser metrics remain approximate |
| REND-02 | Contextual strokes, opacity, multiple strokes, UIGradient, sizing and native parity | Partially implemented | solid outlines behind fill; fixture RoProfile-TextStroke-Comparison.rbxmx; native comparison and contextual gradient open |
| L10N-01 | EN/RU/UK by URL, What’s New history, dated release notes and one-time startup | Completed and tested | audit-editor-workspace.mjs, previous PR #63 CI |
| L10N-02 | Mobile notice, adaptive chrome, preferences and sequential notices | Partially implemented | Chromium mobile context; fresh physical-device acceptance remains |
| SEO-01 | Canonical, hreflang, static localized pages, internal links, Sitemap and IndexNow | Partially implemented | EN/RU/UK static canonical, alternates, Sitemap, H1 and metadata verified; live index status and complete inbound-link sweep remain |
| QA-01 | Real screenshots, offline and stress regression, and native project comparison | Partially implemented | Chromium artifacts and stress fixture; original Nova/Upgrades files and native Studio comparison remain unavailable |
| VIEW-05 | Persistent custom guides, state previews, and full-screen/narrow layout acceptance | Partially implemented | Rulers, snapping guides, pure Preview and device presets exist; persistent movable guides added and exercised in Chromium; additional state previews and narrow interactions remain open |
| GEO-01 | Responsive before/after conversion, constraints, safe areas and native Studio validation | Partially implemented | Responsive Toolkit, Compare Devices and fixtures; nested mixed-unit and native output validation remain |
| FILE-01 | Backup/recovery, version errors and native use as a LocalScript | Partially implemented | Version validation and embedded safe Luau project data exist; recovery workflows and native execution remain |
| TOOL-02 | All 16 built-in template types, branch reuse and native template validation | Partially implemented | studio-editor-templates.mjs; native template sweep remains |
| TOOL-03 | FontFace source/license, script coverage, fallbacks and engine match | Partially implemented | FontFace manifest and offline fallback; browser and Studio metrics differ |
| TOOL-04 | Color alpha, eyedropper, keyboard/touch and gradient gestures | Partially implemented | Color picker and sequence editor; complete gesture and picker coverage remains |

Historical acceptance details are retained in [UI_EDITOR_2_PROGRESS.md](UI_EDITOR_2_PROGRESS.md) and [UI_EDITOR_2_RC_TEST.md](UI_EDITOR_2_RC_TEST.md).

## Acceptance evidence

The main status stays open until the applicable implementation and checks are complete. The browser column tracks the editor itself. Studio checks track Roblox engine behavior independently.

| IDs | Browser implementation | Chromium scenarios | Roblox Studio |
|---|---|---|---|
| GUI-02–05 | GUI and component layouts, preferences, computed properties, scrubbing and keyboard navigation | Category move and export invariance covered by existing suite. Reload, discard, reset, scrubbing and computed properties have targeted scenarios in the workspace suite. Chromium on 2a59feb also verifies Gradient Editor launcher visibility, reset and export invariance. Per-class ordering and locale matrix need additional evidence. | — |
| BAR-02–03 | Reorder, group and separator preferences, live draft, Cancel and Reset | Existing Cancel regression. Apply, group order, visibility across reload and reset are exercised by the workspace suite. Locale and drag matrix remain open. | — |
| VIEW-03–04 | Anchor, dimensions, guide controls and screen-space measurement | Chromium on 2a59feb checks nested transformed anchor position within 2 CSS px and removes the anchor and measurements in Preview. Independent anchor, dimension and distance toggles and export invariance passed in Chromium. Exact line-position coverage remains open. | Compare engine coordinates at the same viewport, insets and UIScale. |
| UI-02–03 | Shared rename dialog, context menu and keyboard access | Targeted Escape, Cancel and Shift+F10 scenarios. Native text-field menu and pointer behavior need additional checks. | — |
| EXP-02, WIN-01, UI-01 | Shared controls and window commands | Workspace suite and the 30-case Chromium matrix cover window bounds, dismissal and representative controls. Physical-device acceptance remains. | — |
| API-02–04 | RichText subset, AutoButtonColor feedback, text and scrolling fields, and stroke modes. Selection references are editable and used in directional Preview navigation. | Chromium on 13eceb9 confirms all four arrow directions in Preview and RBXMX export/import. Additional rich text and scrollbar coverage remains. | Check engine text and stroke rendering, scrolling state and exported properties with Advanced GUI. |

## PR 63 candidate follow-up

| IDs | Candidate changes and acceptance evidence |
|---|---|
| GUI-04–05 | Specialized Color3 rows display type and hint metadata and update the modified indicator after a color change. Existing inspector coverage checks row density, numeric scrubbing, persisted expansions and property layout export invariance. Mixed values for same-class component selections support scalars, booleans, enums, tuple axes, colors and sequences. Name and Parent are per-object operations. |
| EXP-02 | Explorer restores keyboard focus to the corresponding object or child action after rebuilding the hierarchy. Quick insert is exercised through the Explorer in Chromium. |
| WIN-01, UI-01, UI-03 | Shared window options use one command list. Header context reset uses the same handler as the options menu. Maximize and Restore update the visible and accessible names together. Floating height is constrained between toolbar and footer, including the Assets Library. The workspace audit checks window bounds and header Close controls when taking screenshots. |
| VIEW-05 | Drag from either ruler to add a guide. Drag a guide to move it. With a guide focused, use arrows to nudge it or Delete to remove it. Guides are workspace preferences, use relative canvas coordinates, snap with object snapping and hide in Preview. State previews beyond the existing modes remain open. |
| API-03 | Chromium checks both CanvasPosition axes with disabled user scrolling and verifies the RBXMX round trip. The browser uses CSS scrollbars and retains transient scroll positions outside project data. Native scrollbar and touch behavior remain pending. |

### Roblox GUI API capability review

| Area | Current support | Remaining scope and evidence |
|---|---|---|
| GuiObject and GuiButton | Common geometry, appearance, clipping, layout, ordering, interaction, direct selection links and button color feedback. | GuiButton.Modal is editable and exported. Decoration references, haptics and Roblox runtime input routing remain outside the browser simulation. [GuiObject](https://create.roblox.com/docs/reference/engine/classes/GuiObject), [GuiButton](https://create.roblox.com/docs/reference/engine/classes/GuiButton) |
| TextLabel, TextButton and TextBox | Text, alignment, wrapping, FontFace, scaled text, transparency, strokes, text direction, truncation and RichText have project representation. | Browser text shaping, RichText coverage, native TextBox editing/selection and text metrics remain partial. |
| ImageLabel and ImageButton | Asset ID, tint, transparency, scale type, sprite rectangle, slice and tile properties have typed interchange. | Exact sprite, slice and tile rendering requires original texture bytes. ImageButton HoverImage and PressedImage round-trip through RBXMX, and the browser switches thumbnails in Preview. |
| ScrollingFrame | Canvas size, automatic axes, position, direction, enablement, thickness and scrollbar color/transparency are stored and exported. | ElasticBehavior, inset modes, scrollbar side and three texture IDs edit and export. Browser read-only geometry is approximate. Chromium uses CSS scrollbars; custom textures, scrollbar side, some inset rules and native elasticity need Roblox Studio. [ScrollingFrame](https://create.roblox.com/docs/reference/engine/classes/ScrollingFrame) |
| UIStroke | Component schema exposes sizing, position, offset, join, apply mode, color, thickness, transparency, enabled and ZIndex. | LineJoinMode round-trips through the editor schema. Round and Bevel rendering on square borders are browser approximations. Contextual gradient strokes and rendering parity need Studio. The engine documentation notes that some stroke properties may need Improved UIStrokes. [UIStroke](https://create.roblox.com/docs/reference/engine/classes/UIStroke) |
| ViewportFrame and VideoFrame | GUI container geometry and typed class interchange. | Video asset ID and looping are editable and exported. Full ViewportFrame 3D rendering, camera and scene editing, and VideoFrame playback are deferred for future updates and are outside this release gate. [ViewportFrame](https://create.roblox.com/docs/reference/engine/classes/ViewportFrame), [VideoFrame](https://create.roblox.com/docs/reference/engine/classes/VideoFrame) |

## Mixed values and window acceptance

- Same-class component edits are atomic and undo together. Compound edits preserve untouched axes per component. Color and gradient tools start from the active component and apply explicit edits to the selected components of that class.
- Customize Toolbar, Customize Properties and rename dialogs use shared editor headers. Apply and Cancel remain visible on long customization forms.
- Run `node scripts/audit-editor-windows.mjs` to check Editor Settings, both customization dialogs, templates, Insert, Toolbox, Assets Library, shortcuts, ScreenGui, project usage, Responsive Toolkit, device comparison, rename, font, gradient, and color. The matrix covers EN, RU and UK, light and dark, and widths 360, 390, 768, 1366 and 1920 px.
- The browser audit exercises independent anchor, dimensions and distance toggles. Native verification still covers text, UIStroke joins, contextual gradient strokes, Safe Insets, scrollbars and image behavior with Roblox assets.

## Release candidate verification

- The three checks on PR #63 commit `80f145a` passed. Their scope includes the editor interaction suites and the 30-case window matrix.
- Changelog entries are localized in EN, RU and UK and marked as a release candidate. Roblox API property identifiers, class names and user content keep their original spelling.
