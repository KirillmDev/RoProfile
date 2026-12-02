# RoProfile assets

- `icons/` — shared SVG and PNG icon pack.
- `logos/` — brand logo.
- `banners/` — current promotional and product banners.
- `banners/archive/` — previous promotional banners.
- `screenshots/` — product screenshots.
- `archive/` — retained legacy images with an unknown original role.

Use `/assets/banners/RoProfile-Neon-Developer-Platform.png` for new social previews and `/assets/logos/RoProfile_Logo.png` for the brand logo.

The two legacy root image paths `RoProfile_Logo.png` and `RoProfile-Futuristic-Roblox-Toolkit-NewBanner.png` intentionally remain available for previously shared URLs, cached link previews and Discord messages. New code should use the organized paths. Root `favicon.svg` and site-level `/favicon.png` remain unchanged. Duplicate extensionless screenshot files were removed; the PNG originals are retained under `screenshots/`.

JavaScript and CSS remain at their existing locations to avoid breaking module imports and deployed URLs.
