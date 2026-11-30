# RoProfile

A modern Roblox profile utility for Discord, with a GitHub Pages website and a Cloudflare Workers bot/API.

**Website:** https://kirillmdev.github.io/RoProfile/  
**Cloudflare Worker:** https://roprofile.robloxtop1742.workers.dev/  
**Version:** 1.7.0

## Project structure

- `docs/`: GitHub Pages website (HTML, CSS, JS, SVG), command directory and legal pages.
- `worker/src/index.js`: Cloudflare Worker: nine Discord commands and public Roblox profile lookup.
- `worker/wrangler.toml`: Cloudflare deploy configuration.
- `.github/workflows/check.yml`: code checks on pushes and pull requests.
- `.github/workflows/deploy-worker.yml`: optional automatic Cloudflare deployment.

## Enable GitHub Pages

In GitHub: **Settings → Pages → Build and deployment → Deploy from a branch → main → /docs → Save**.

The following URLs will become available after Pages publishes:
- https://kirillmdev.github.io/RoProfile/
- https://kirillmdev.github.io/RoProfile/commands/
- https://kirillmdev.github.io/RoProfile/terms/
- https://kirillmdev.github.io/RoProfile/privacy/

The last two are the URLs to enter into Discord Developer Portal → General Information.

## Backend deployment

The existing Discord Interactions Endpoint is `https://roprofile.robloxtop1742.workers.dev/`. Keep it unchanged.

In Cloudflare Worker **Settings → Variables and Secrets**, retain:
- `DISCORD_PUBLIC_KEY` — Discord application's public key.
- `DISCORD_BOT_TOKEN` — bot credential, type **Secret** (for application emojis).

- `ROBLOX_OPEN_CLOUD_API_KEY` — optional thumbnail read API key, type **Secret**.
- `ROPROFILE_CACHE` — KV namespace binding declared in Wrangler.

**Do not publish secret values in GitHub or the website.** `keep_vars = true` preserves dashboard variables. /health reports configuration only.

To enable automatic Cloudflare deployment, add these **GitHub repository secrets** under Settings → Secrets and variables → Actions:
- `CLOUDFLARE_API_TOKEN` — a Cloudflare API token with Workers Scripts: Edit for the account.
- `CLOUDFLARE_ACCOUNT_ID` — your Cloudflare account ID.

Workflow deploys `worker/` when changed on `main`. Without these two GitHub secrets it skips deployment; website publishing is independent. Existing Worker stays live until successfully deployed.

### Manual backend deployment

You can instead install Wrangler locally:

```bash
cd worker
npm install
npx wrangler deploy
```

Ensure you have authenticated Wrangler to the correct Cloudflare account before deployment. Do not overwrite a working Worker without a backup.

### API

- `GET /health`: version and health metadata.
- `GET /api/profile?username=SomeUsername`: public Roblox profile information (browser CORS restricted to GitHub Pages origin).
- `POST /`: verified Discord interactions (signature checked).

## Discord commands

`/profile`, `/robux`, `/avatar`, `/banner`, `/userid`, `/compare`, `/botinfo`, `/ping`, and `/help`.

The `/robux` amount is explicitly a **fictional simulated balance**, not Roblox currency data.

## Privacy and legal review

Terms and Privacy are preliminary templates and must be reviewed before broad publication. Confirm the actual logging/retention settings in Cloudflare, and provide a suitable support contact. Never post private data or secret tokens in public GitHub issues.

Unofficial utility; not affiliated with Roblox or Discord.


## Search engine indexing (GitHub Pages)

Canonical website: https://kirillmdev.github.io/RoProfile/

Canonical pages:
- https://kirillmdev.github.io/RoProfile/commands/
- https://kirillmdev.github.io/RoProfile/terms/
- https://kirillmdev.github.io/RoProfile/privacy/

The website includes canonical URLs, descriptions, Open Graph and Twitter cards,
JSON-LD for the homepage, and a project-level sitemap at:
https://kirillmdev.github.io/RoProfile/sitemap.xml

To add Google Search Console, create a **URL-prefix** property for
`https://kirillmdev.github.io/RoProfile/`. Use the HTML tag verification
method and insert Google's exact verification meta tag into the head of
`docs/index.html`. Do not fabricate a token or put one in a sample file.
After verification, submit the sitemap URL under **Sitemaps** and inspect the
homepage and canonical subpages. Indexing timing and ranking are determined
by search engines and are not guaranteed.

The old `.html` URLs are legacy compatibility pages with client-side redirects,
not HTTP 301 responses. To control HTTP redirects at the edge, use a custom
domain and compatible proxy/hosting.

GitHub Pages project sites cannot control the domain-level
`https://kirillmdev.github.io/robots.txt` from this repository.
The file in `docs/robots.txt` is accessible at the project path but
is not a substitute for domain-root robots.txt.

## Website lookup troubleshooting

The frontend calls the existing Cloudflare Worker endpoint
`https://roprofile.robloxtop1742.workers.dev/api/profile?username=Roblox`.
If the Worker was not deployed to v1.7.0, the endpoint may be absent and the
browser may show a network/CORS error.

The GitHub workflow intentionally skips Worker deployment if
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` GitHub Actions secrets
are not set. Configure these, run the deploy workflow, and check
`/health` returns `"version":"1.7.0"` before testing website lookup.

## Reliability

See [CHANGELOG.md](CHANGELOG.md) and [architecture notes](worker/ARCHITECTURE.md). Run `cd worker && npm test` before deployment.
