# RoProfile assets

- `icons/` — shared SVG and PNG icon pack.
- `logos/` — brand logo and `RoProfile_Favicon.png` (current RP identity).
- `banners/` — current promotional and product banners.
- `banners/archive/` — previous promotional banners.
- `screenshots/` — product screenshots.

Use `/assets/banners/RoProfile-Neon-Developer-Platform.png` for new social previews and `/assets/logos/RoProfile_Logo.png` for the brand logo.

The two legacy root image paths `RoProfile_Logo.png` and `RoProfile-Futuristic-Roblox-Toolkit-NewBanner.png` intentionally remain available for previously shared URLs, cached link previews and Discord messages. New code should use the organized paths. The current favicon is `logos/RoProfile_Favicon.png`; `/favicon.png` is its stable public alias and is used by every page for browser, search engine and Apple Touch icons. `favicon.svg` is a legacy compatibility asset, not the active icon. Duplicate extensionless screenshot files were removed; the PNG originals are retained under `screenshots/`.

JavaScript and CSS remain at their existing locations to avoid breaking module imports and deployed URLs.
