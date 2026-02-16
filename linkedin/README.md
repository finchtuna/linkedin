# Warm Intro Generator

Bookmarklet + Cloudflare Worker that drafts warm intro emails from a LinkedIn profile.

## Current Status

This repo is a pilot prototype. Before sharing with 5 users, complete the items in `docs/pilot-readiness.md`.

## How It Works

1. Open a LinkedIn profile page.
2. Click the bookmarklet.
3. Script scrapes profile fields and opens a side panel.
4. User enters connector name/email.
5. Worker calls Claude and returns two drafts.
6. User opens Gmail compose or copies text.

## Security Model

- Anthropic API key stays in the Cloudflare Worker secret (`ANTHROPIC_API_KEY`).
- `warm-intro.js` must never include the Anthropic key.
- Production worker should not allow open public access. Add:
1. Origin allowlist.
2. Client auth token or request signature.
3. Rate limiting.

## Setup (Cross-Platform)

### Step 1: Deploy the Cloudflare Worker

Prerequisites:

- Cloudflare account
- Node.js 18+
- Anthropic API key

Install Wrangler and login:

```bash
npm install -g wrangler
wrangler login
```

Create worker project:

```bash
mkdir warm-intro-worker
cd warm-intro-worker
mkdir src
```

Copy `worker.js` from this repo into `src/index.js`.

- macOS/Linux:

```bash
cp /path/to/worker.js src/index.js
```

- Windows PowerShell:

```powershell
Copy-Item C:\path\to\worker.js src\index.js
```

Create `wrangler.toml`:

```toml
name = "warm-intro"
main = "src/index.js"
compatibility_date = "2024-01-01"
```

Set secret and deploy:

```bash
wrangler secret put ANTHROPIC_API_KEY
wrangler deploy
```

Save the deployed URL (example: `https://warm-intro.your-subdomain.workers.dev`).

### Step 2: Host `warm-intro.js`

1. Open `warm-intro.js`.
2. Replace `API_URL` with your deployed worker URL.
3. Host `warm-intro.js` on any static host (Cloudflare Pages, GitHub Pages, Netlify, Vercel).

Cloudflare Pages example:

```bash
wrangler pages deploy ./folder-with-js --project-name warm-intro-assets
```

### Step 3: Create Bookmarklet

Replace `YOUR_HOSTED_JS_URL`:

```text
javascript:void((function(){var s=document.createElement('script');s.src='YOUR_HOSTED_JS_URL/warm-intro.js?v='+Date.now();document.head.appendChild(s)})())
```

### Step 4: Install Bookmarklet

1. Add a new browser bookmark.
2. Name: `Warm Intro`.
3. Paste bookmarklet string as URL.
4. Test on a LinkedIn profile page.

## Known Limitations

- LinkedIn selectors are brittle and may break when the DOM changes.
- Current UI uses `innerHTML` in multiple places and needs stricter XSS-safe rendering.
- Gmail compose URLs can fail for long bodies.
- Claude output parsing currently depends on regex extraction.

## Pilot Rollout Notes

- Keep pilot users to Chrome desktop first.
- Give users a 2-minute setup video and copy-paste bookmarklet text.
- Prepare fallback instructions for manual copy-paste when Gmail link fails.
- Track each error with screenshot + page URL + timestamp.

## File Structure

```text
warm-intro/
|-- worker.js
|-- warm-intro.js
|-- README.md
`-- docs/pilot-readiness.md
```