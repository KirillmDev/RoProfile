# RoProfile UI Editor 3.0

Draft development. Native Roblox Studio acceptance is tracked separately from browser verification. See [handoff](HANDOFF.md).

| Stage | Status and acceptance |
| --- | --- |
| 1. Project architecture | RPUI 11 animation schema and RPUI 12 procedure/timing schema with stable IDs, validation and legacy decoding. Finish lifecycle coverage for copying and script references. |
| 2. Animation Library and Timeline | Implemented create, rename, duplicate, delete, search and grouping. Keyframe inputs and drag, multiselect clipboard, snapping, zoom and Undo/Redo are available. Browser acceptance pending. |
| 3. Animation Preview and Luau | Canvas sampling and TweenService output cover Linear, Quad, Cubic and Sine, plus UIScale, UIStroke and UIGradient tracks. Delay, finite repeats, yoyo and completion are implemented. Native Studio acceptance remains open. |
| 4. Explorer and Script Editor | LocalScript and ModuleScript use the existing hierarchy. Manual edit, save, copy, download and RBXMX source serialization are implemented. Visual source, highlighting and search remain open. |
| 5. Visual Logic Editor | Canvas-object and clip selectors, draggable block stacks, nested branches, property values, conditions, variables, RPUI storage and Luau compilation are wired. Palette search, block clipboard and a generated Luau view are available. Browser and native acceptance remain open. |
| 6. Interactive Preview | Canvas dispatches pointer, keyboard and text events to a bounded, isolated runtime. Demo reset is covered by the pending Chromium audit. |
| 7. Import and export | Verify RPUI compatibility and RBXMX script preservation. Document Roblox Studio execution and Script.Source limitations. |
| 8. Demo project | File → Interactive Logic Demo creates a project with hover, Activated, open and close flows, plus variables and conditions. |
| 9. UI, locales and PWA | Verify EN/RU/UK, both themes, window bounds, offline loading and large projects. |
| 10. Final acceptance | Run focused regressions and native Studio checks. Await explicit publication approval. |
