# RoProfile

A modern Roblox profile utility for Discord, with a GitHub Pages website and a Cloudflare Workers bot/API.

**Website (after enabling Pages):** https://kirillmdev.github.io/RoProfile/  
**Cloudflare Worker:** https://roprofile.robloxtop1742.workers.dev/  
**Version:** 1.3.0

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
- https://kirillmdev.github.io/RoProfile/commands.html
- https://kirillmdev.github.io/RoProfile/terms.html
- https://kirillmdev.github.io/RoProfile/privacy.html

The last two are the URLs to enter into Discord Developer Portal → General Information.

## Backend deployment

The existing Discord Interactions Endpoint is `https://roprofile.robloxtop1742.workers.dev/`. Keep it unchanged.

In Cloudflare Worker **Settings → Variables and Secrets**, retain:
- `DISCORD_PUBLIC_KEY` — Discord application's public key.
- `DISCORD_BOT_TOKEN` — bot credential, type **Secret** (for application emojis).

**Do not publish these values in GitHub or the website.**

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
