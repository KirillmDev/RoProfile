# RoProfile UI Editor 3.0

Draft development. Native Roblox Studio acceptance is tracked separately from browser verification. See [handoff](HANDOFF.md).

| Stage | Status and acceptance |
| --- | --- |
| 1. Project architecture | RPUI 11 animation schema and RPUI 12 procedure/timing schema with stable IDs, validation and legacy decoding. Explorer duplicate/paste remap owned procedures, animation tracks and references together. Cross-project copies omit procedures with external references. |
| 2. Animation Library and Timeline | Implemented create, rename, duplicate, delete, search and grouping. Keyframe inputs and drag, multiselect clipboard, snapping, zoom and Undo/Redo are available. Scrubbable ruler, pause/resume and grouped keyframe dragging added. Browser audit includes animation library create, rename, duplicate and delete. |
| 3. Animation Preview and Luau | Canvas sampling and TweenService output cover Linear, Quad, Cubic and Sine, plus UIScale, UIStroke and UIGradient tracks. Delay, finite repeats, yoyo and completion are implemented. Native Studio acceptance remains open. |
| 4. Explorer and Script Editor | LocalScript and ModuleScript use the existing hierarchy. Manual edit, save, copy, download and RBXMX source serialization are implemented. Source and generated views include Luau highlighting, line numbers, search and indentation. Manual changes save independently of generated Luau. |
| 5. Visual Logic Editor | Canvas-object and clip selectors, draggable block stacks, nested branches, property values, conditions, variables, RPUI storage and Luau compilation are wired. Palette search, block clipboard and a generated Luau view are available. Explorer Object events opens an object-scoped procedure list. Native acceptance remains open. |
| 6. Interactive Preview | Canvas dispatches pointer, keyboard and text events to a bounded, isolated runtime. Demo activation and reset are covered by the existing Chromium audit. Verify more native event parity in Studio. |
| 7. Import and export | RPUI legacy decoding and generated RBXMX restoration are covered by regression tests. Native Roblox Studio execution remains open. |
| 8. Demo project | File → Interactive Logic Demo creates a project with hover, Activated, open and close flows, plus variables and conditions. |
| 9. UI, locales and PWA | Verify EN/RU/UK, both themes, window bounds, offline loading and large projects. |
| 10. Final acceptance | Run focused regressions and native Studio checks. Await explicit publication approval. |

Canvas Ctrl/Cmd selection uses the Explorer selection state and existing group transforms. Shared text properties apply to all selected text classes. The Chromium workspace regression covers these edits, reload and RPUI, Luau and RBXMX round trips. Native Studio verification of imported TextScaled remains open.

### Animation workflow overhaul

- Docked and floating Timeline, stored dock height, keyboard resize, transport icons, ruler, snapping and timeline zoom.
- Auto Key records actual changed animatable channels at the playhead and inserts the base value at zero for new tracks. Canvas transforms commit once per gesture. Properties retains manual keyframe controls.
- Timeline keyframes use a fixed horizontal translation for all interaction states. Tracks group by object with collapse controls. Box selection, frame navigation, group moves and the frame context menu are available.
- Graph mode displays numeric channels, interpolated segments and editable keyframes. Export uses native TweenService easing enums. Exact easing parity remains a native Studio check.
- Compact Visual Logic blocks, nested branches, drop feedback, board pan/zoom and block context actions use the existing interpreter and export.
- Chromium workflow includes Resize → Size-only recording, property edits, playback, MouseEnter wiring and project restore. Check the draft PR Actions for execution status.

### Workspace mode and design pass

- Design, Animation, Visual Logic and Code share the active project. Mode-specific panel profiles and session Canvas views are independent of project data.
- Timeline controls use a compact ribbon and a single ruler/track scroll area. Dock resize freezes the effective Canvas zoom.
- Properties uses inline 16-pixel keyframe targets and distinguishes available fields, animated tracks and matching keys at the playhead.
- Visual Logic workspace shows separately movable event stacks, supports sequence moves and procedure-map navigation, and retains typed fields and the existing RPUI model.
- The Chromium workflow captures Design, Animation, Visual Logic and Code. See the draft PR Actions for execution status and downloadable screenshots.
