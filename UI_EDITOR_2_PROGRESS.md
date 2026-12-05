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

## Full acceptance work still open

- Workspace: match the approved concept more closely at desktop resolutions, including panel arrangement, compact icon toolbar, contextual menus and bottom status. Add panel dragging/rearrangement if needed by the reference and check overflow, fullscreen exit, mobile touch alternatives and narrow layouts. Check all modes in light/dark and each locale.
- Explorer: add multi-object transforms and duplicate/context actions where appropriate, keyboard tree navigation and richer drop feedback. Offer visible root-level insert/reuse controls and represent explicit UI constraint/layout/modifier instances. Make selection, lock and preview visibility behavior coherent across tree, Canvas and Properties.
- Object model: complete all requested GUI controls and supported modifiers/layouts/constraints. Validate class/parent combinations and singleton modifiers, accurately implement supported behavior, provide clear limitations where Roblox engine simulation is unavailable and link the fields to export and imports. Preserve compatibility for existing projects and branch files.
- Canvas: multi-selection manipulation, eight resize handles, rotation, rulers and guides, snapping to edges/centers, alignment and distribution, send forward/backward, richer device presets/safe-area overlays and state previews. Improve drag performance through targeted geometry updates instead of recreating the entire stage. Verify nested rotated and scaled geometry.
- Properties: searchable and categorized schema-backed inspector with true Roblox types and enum controls. Cover mixed values for multi-selection, resets/defaults, units/validation, extra typography, images, scrolling, constraints and layouts. Implement responsive text and check engine parity in Studio.
- Scale Toolkit: add constraint creation, aspect-ratio workflow and richer device/safe-area testing. Check conversions at each preset, nested and mixed units including edge cases and precision, and verify Luau in Roblox Studio.
- Project/file workflows: verify download → Studio execution using a LocalScript, build and test .rbxmx import/export with typed allowlists and documented scope, add safe subset parsing for external Luau only where practical. Add backup/recovery/version errors and confirm compatibility across versions, project limits and branches. Never evaluate imported scripts.
- Templates: complete Basic Button, Icon Button, Notification, Modal Dialog, Main Menu, Settings Panel, Shop Item, Inventory Slot, Progress Bar, Health Bar, Sidebar, Tab Bar, Search Field, Dropdown, Toggle and Admin Panel. Add categories, genuine visual previews and explicit exchange controls for locally saved templates. Preserve modifiers, gradients and fonts.
- FontFace: expose license/source details where useful, validate custom Roblox font IDs/source types without importing arbitrary URLs, expand reliable weight/style matching and confirm visual comparison, fallback and persistence. Verify Unicode, export-only and offline behavior; no new font download is required.
- Color/gradient: favorite swatches and explicit project palette serialized with the project, alpha linked only to applicable Transparency property, more detailed keyboard/touch verification. Replace the three-stop gradient with arbitrary sorted ColorSequence and NumberSequence points, draggable timelines, editable offsets, presets, reversals and supported stroke gradients. Verify one undo per gesture, import/export validation and layered appearance.
- Release: run full browser and static suites, PWA and three locales, do visual comparison on 1920×1080 and 1366×768 and check mobile. Verify actual Studio imports/LocalScript output, document supported/approximate behavior, update changelog and publish verified scope.

Use the original brief for exact expectations. This checklist records remaining work without removing requirements.
