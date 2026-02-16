# Warm Intro V2 — Progress Log (Feb 15, 2026)

## What We Built
A LinkedIn bookmarklet that scrapes mutual connections AND their emails from any profile, then opens a popup UI where users pick a mutual from a searchable dropdown (with email auto-filled) to generate warm intro request emails.

## What Works
1. **Profile scraping** — Name, title, company extracted from LinkedIn profile page
2. **Mutual connection scraping** — Clicks "N mutual connections" link, SPA navigates to search results, scrapes names + publicIds from `<a href="/in/{publicId}">` elements
3. **Email scraping** — Visits each mutual's profile by clicking their real `<a>` link in search results, clicks "Contact Info" button, reads `<a href="mailto:">` element, then `history.back()` to search results and repeats
4. **Popup UI** — Searchable autocomplete dropdown, email auto-fills on selection, generates intro emails via Cloudflare Worker + Claude API
5. **Deployment** — Setup page on Cloudflare Pages with drag-to-install bookmarklet

## Current Status
- Tested on Minh Nguyen's profile: 14 mutuals found, 2 emails captured
- Only 2/14 emails found because most LinkedIn users don't share email in Contact Info
- Full cycle takes ~1-2 minutes for ~15 mutuals

## Architecture
```
linkedin/
├── warm-intro.js          — Bookmarklet source (readable)
├── bookmarklet-oneline.txt — Minified single-line bookmarklet
├── bookmarklet-html.txt    — HTML-encoded for setup.html href
├── warm-intro-assets/
│   ├── index.html          — Popup UI (autocomplete, email gen)
│   ├── setup.html          — Install page with drag-to-bookmark button
│   └── (deployed to Cloudflare Pages: warm-intro-assets.pages.dev)
└── docs/
    └── bookmarklet-lessons.md — CSP/technical constraints
```

## Key Technical Discoveries (CRITICAL for anyone working on this)

### LinkedIn CSP/Security Constraints
- **Trusted Types CSP** blocks `innerHTML` — must use DOM APIs (`createElement`, `textContent`, `setAttribute`)
- **External script loading blocked** — no `<script src>` to outside domains
- **`fetch()` to outside domains blocked** — can't call external APIs from LinkedIn page
- **Cross-Origin-Opener-Policy (COOP)** blocks reading `popup.document` across windows
- **Same-origin `fetch("/in/username/")` returns empty SPA shell** — no rendered content

### LinkedIn SPA Navigation
- **LinkedIn uses Ember.js** with a custom SPA router
- **Clicking REAL DOM elements** (links rendered by LinkedIn) triggers proper SPA navigation ✅
- **Creating new `<a>` elements and clicking them** does NOT trigger SPA router — causes full page reload ❌
- **Hijacking existing link's href** (changing href, clicking, restoring) navigates to the ORIGINAL route, not the modified href ❌
- **`history.pushState` + `popstate`** — Ember router intercepts but goes to /404/ ❌
- **Old Voyager REST API** (`/voyager/api/identity/profiles/{id}/profileContactInfo`) returns 410 Gone ❌
- **GraphQL guessed endpoints** return 400 Bad Request ❌

### What DOES Work for Navigation
1. **Clicking LinkedIn-rendered `<a>` elements** — proper SPA navigation ✅
2. **`history.back()`** — returns to previous SPA page correctly ✅
3. **Clicking "Contact Info" button** — opens overlay, email appears in `<a href="mailto:">` ✅
4. **Popup blocker mitigation** — `window.open("about:blank")` synchronously, then set `popup.location.href` later ✅

### Data Format
```javascript
// Data passed to popup via URL hash
{
  name: "Minh Nguyen, PharmD",
  title: "...",
  company: "...",
  summary: "",
  mutuals: [
    { name: "Riana Ramos", publicId: "riana-ramos", email: "riana@example.com" },
    { name: "John Doe", publicId: "john-doe-123", email: "" }
  ]
}
```

### Bookmarklet Build Process
1. Edit `warm-intro.js` (readable source)
2. Minify: collapse newlines to spaces, collapse multiple spaces
3. Strip trailing semicolon (`;` inside `void()` is a syntax error!)
4. Wrap: `javascript:void(CODE_HERE)`
5. Validate: `new Function(code)` must not throw
6. HTML-encode for setup.html: `&` → `&amp;`, `"` → `&quot;`, `<` → `%3C`, `>` → `%3E`
7. Deploy: `npx wrangler pages deploy . --project-name warm-intro-assets`

## Failed Approaches (Don't Retry These)
| Approach | Result |
|---|---|
| `fetch("/in/username/")` to get profile HTML | Empty SPA shell, no content |
| Read `popup.document` across windows | COOP blocks cross-origin access |
| `/voyager/api/identity/profiles/{id}/profileContactInfo` | 410 Gone |
| `/voyager/api/graphql?queryId=...` (guessed) | 400 Bad Request |
| `/voyager/api/search/blended` | 404 |
| `/voyager/api/relationships/sharedConnections` | 404 |
| `history.pushState` + `popstate` event | Ember routes to /404/ |
| Create temp `<a>`, click it | Full page reload, kills script |
| Hijack existing link's href, click | Navigates to original route, not modified |
| PerformanceObserver for Contact Info API calls | No API calls — data pre-loaded |
| Search page HTML for embedded email data | No `emailAddress` in HTML/scripts/code elements |

## Remaining Issues / Improvements
1. Only 2/14 emails found (most users don't share email) — this is a LinkedIn data limitation, not a bug
2. Title scraping sometimes grabs non-title text (e.g., "You both study at...")
3. Could add a "skip email scan" option for faster loading
4. The `history.go(-(N))` at the end to return to original profile may not always land correctly
5. Toast disappears after navigating away from search results (gets removed by LinkedIn's SPA re-render)
