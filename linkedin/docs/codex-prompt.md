# Codex Prompt — Warm Intro V2 Improvements

## Task
Improve the Warm Intro LinkedIn bookmarklet. The project has 4 files. Read all 4 files first, then make the improvements listed below. After editing `warm-intro.js`, you MUST rebuild the bookmarklet and update `setup.html` (steps in Build Process section).

## Files
- `linkedin/warm-intro.js` — Bookmarklet source (readable JavaScript, single IIFE)
- `linkedin/warm-intro-assets/index.html` — Popup UI (single HTML file with inline CSS/JS)
- `linkedin/warm-intro-assets/setup.html` — Install page with bookmarklet drag button
- `linkedin/bookmarklet-oneline.txt` — Generated single-line bookmarklet (rebuild from warm-intro.js)

## Critical Technical Constraints (DO NOT VIOLATE)
1. **No `innerHTML`** — LinkedIn's Trusted Types CSP blocks it. Use `document.createElement()`, `textContent`, `setAttribute()` only.
2. **Bookmarklet must be a single line** — No `//` comments, no literal newlines. Wrap in `javascript:void((function(){...})())`.
3. **No external fetch/script** — LinkedIn blocks `fetch()` to outside domains and `<script src>` tags.
4. **SPA navigation only works by clicking REAL LinkedIn-rendered DOM elements** — Do NOT create new `<a>` elements and click them (causes page reload). Do NOT use `history.pushState` (routes to 404). Do NOT change an existing link's `href` and click it (navigates to original route).
5. **`history.back()` works** for returning to previous SPA page.
6. **Popup blocker mitigation** — Call `window.open("about:blank")` synchronously at the start, then set `popup.location.href` later after async work completes.
7. **Trailing semicolon bug** — When wrapping code in `void()`, strip trailing `;` from the IIFE. `void((function(){})();)` is a syntax error. Correct: `void((function(){})())`.

## Current Working Flow
1. User clicks bookmarklet on a LinkedIn profile page
2. Scrapes target's name (from `document.title`), title (from `<p>` elements), company
3. Opens popup window (`about:blank`) synchronously to avoid popup blocker
4. Finds "N mutual connections" link by regex `/\d+\s+(?:other\s+)?mutual\s+connection/i` on all `<a>` elements
5. Clicks mutuals link → LinkedIn SPA navigates to search results page
6. Polls for `<a href="/in/{publicId}">` elements until stable count (names scraped)
7. For each mutual: clicks their real `<a>` element in search results → SPA navigates to profile → finds and clicks "Contact info" button → waits for `<a href="mailto:">` element → reads email → `history.back()` → waits for search results to re-render → next mutual
8. After all mutuals processed, navigates popup to `https://warm-intro-assets.pages.dev/#ENCODED_DATA`
9. Popup UI shows searchable autocomplete of mutuals with email auto-fill

## Improvements to Make

### 1. Fix title scraping
The title scraper sometimes grabs non-title text like "You both study at UC Irvine and Roseman University of Health Sciences". The first `<p>` matching heuristic should also check the element is near the top of the page (within the profile header area). Consider looking for the `<div class="text-body-medium">` element that LinkedIn uses for the headline, or check if the `<p>` element is within the first 500px of the page vertically (`getBoundingClientRect().top < 500`).

### 2. Keep toast visible during email fetching
The toast ("Fetching emails... 3/17") disappears when LinkedIn SPA navigates to a profile page because LinkedIn's re-render removes non-LinkedIn DOM elements. Fix: re-inject the toast into `document.body` on each poll cycle if it's been removed. Check `toast.parentNode` — if null, re-append it.

### 3. Better return navigation after completion
Currently uses `window.history.go(-(data.mutuals.length))` which may not land on the original profile if some navigations failed or extra history entries were added. Instead, save `originalUrl` and after the popup is opened, use a simple approach: find any `<a>` on the page, note its href, change href to originalUrl, click it, restore href. Wait — that doesn't work (constraint #4 above). Better approach: just call `window.history.go(-999)` then `setTimeout` to `window.location.href = originalUrl` after a delay. Actually, simplest: just do `window.location.href = originalUrl` since the bookmarklet's work is done and we don't need to preserve script context anymore.

### 4. Add email count badge in popup
In `index.html`, the badge shows "14 mutuals found · 2 emails". This already works. Make sure the email count is correct by counting mutuals where `.email` is truthy.

### 5. Show "no email shared" indicator in autocomplete dropdown
In the autocomplete dropdown in `index.html`, mutuals without an email should show "(no email shared)" in gray next to their name, so the user knows before selecting.

## Build Process (MUST follow after editing warm-intro.js)
```bash
# 1. Minify warm-intro.js to single line
node -e "
var fs = require('fs');
var code = fs.readFileSync('linkedin/warm-intro.js', 'utf8').trim();
var oneline = code.replace(/\r?\n/g, ' ').replace(/  +/g, ' ');
oneline = oneline.replace(/;\s*$/, '');
var bookmarklet = 'javascript:void(' + oneline + ')';
try { new Function(oneline); console.log('VALID'); } catch(e) { console.log('INVALID: ' + e.message); process.exit(1); }
fs.writeFileSync('linkedin/bookmarklet-oneline.txt', bookmarklet);
console.log('bookmarklet-oneline.txt written, length: ' + bookmarklet.length);
"

# 2. HTML-encode and update setup.html
node -e "
var fs = require('fs');
var bookmarklet = fs.readFileSync('linkedin/bookmarklet-oneline.txt', 'utf8');
var html = bookmarklet.replace(/&/g, '&amp;').replace(/\"/g, '&quot;').replace(/</g, '%3C').replace(/>/g, '%3E');
var setup = fs.readFileSync('linkedin/warm-intro-assets/setup.html', 'utf8');
var updated = setup.replace(/(<a class=\"bookmarklet-btn\" href=\")([^\"]*)(\")/,function(m,b,o,a){return b+html+a;});
fs.writeFileSync('linkedin/warm-intro-assets/setup.html', updated);
console.log('setup.html updated');
"
```

## Data Format Reference
```javascript
// Passed to popup via URL hash: encodeURIComponent(JSON.stringify(data))
var data = {
  name: "Minh Nguyen, PharmD",        // from document.title
  title: "Pharmacist at Walgreens",    // from <p> elements
  company: "Walgreens",                // parsed from title
  summary: "",                         // unused currently
  mutuals: [
    { name: "Riana Ramos", publicId: "riana-ramos", email: "riana@email.com" },
    { name: "John Doe", publicId: "john-doe-123abc", email: "" }  // no email shared
  ]
};
```

## Deployment
After build, deploy with: `npx wrangler pages deploy linkedin/warm-intro-assets --project-name warm-intro-assets`
Cloudflare account ID: 5a1d5bfbb4f822fa67675bba5a772cd1
