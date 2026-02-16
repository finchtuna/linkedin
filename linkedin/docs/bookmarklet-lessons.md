# Bookmarklet Deployment Lessons Learned

## Problem Summary

Deploying a bookmarklet on LinkedIn took multiple failed attempts because LinkedIn enforces strict Content Security Policy (CSP) and Trusted Types. These constraints were not checked before writing deployment code.

## Mistakes Made (in order)

### 1. Tried loading an external script via `<script src="...">`
- **What we did**: Built a bookmarklet that injected a `<script>` tag pointing to Cloudflare Pages.
- **Why it failed**: LinkedIn CSP blocks loading scripts from unauthorized external domains.
- **Time wasted**: ~15 min debugging "nothing happens."

### 2. Tried `fetch()` + `eval()` to load the script
- **What we did**: Bookmarklet fetched the JS file and eval'd it.
- **Why it failed**: LinkedIn CSP also blocks `fetch()` to unauthorized origins. Got "Failed to fetch."
- **Time wasted**: ~5 min.

### 3. Tried URI-encoding the entire script into the bookmarklet
- **What we did**: `javascript:` + `encodeURIComponent(code)`.
- **Why it failed**: The browser doesn't auto-decode URI-encoded bookmarklets the way we expected. The encoded version was 23KB and silently did nothing.
- **Time wasted**: ~5 min.

### 4. Tried raw (unencoded) inline bookmarklet with newlines
- **What we did**: `javascript:` + raw multi-line code.
- **Why it failed**: Bookmarklets are treated as a single line. Newlines break execution.
- **Time wasted**: ~5 min.

### 5. Stripped comments but broke JS syntax
- **What we did**: Removed `//` comment lines, collapsed to single line.
- **Why it failed**: Some `//` comments were on lines with code (e.g., after `const STORAGE_KEY = "warmIntroProfile";`), and stripping them broke the code. First attempt at regex comment removal also hit edge cases.
- **Time wasted**: ~5 min.

### 6. Single-line bookmarklet ran but `innerHTML` was blocked
- **What we did**: Valid single-line JS ran on LinkedIn but nothing appeared.
- **Why it failed**: LinkedIn uses Trusted Types CSP which blocks `element.innerHTML = "..."`. The `createPanel()` function used innerHTML to build the entire UI, so the panel's children were never created. This caused `document.getElementById("wi-close")` to return `null`, throwing a silent error.
- **How we found it**: User checked F12 Console and saw `Cannot set properties of null (setting 'onclick') at createPanel`.
- **Time wasted**: ~10 min.

## The Fix

Rewrote ALL `innerHTML` assignments in `warm-intro.js` to use DOM APIs:
- `document.createElement()` instead of HTML strings
- `element.textContent` instead of `innerHTML` for text
- `element.style.cssText` for inline styles
- `style.textContent` for CSS (style elements allow textContent)
- `element.appendChild()` to build the DOM tree

## Rules for Next Time

### Before writing any bookmarklet for a third-party site:

1. **Check the site's CSP first.** Open DevTools > Network tab > load the page > click the main document > check `Content-Security-Policy` response header. Or check Console for CSP violation warnings.

2. **Assume `innerHTML` is blocked.** Modern sites (LinkedIn, Google, Facebook, etc.) use Trusted Types. Always use DOM APIs (`createElement`, `textContent`, `appendChild`).

3. **Assume external script loading is blocked.** Don't rely on `<script src>` or `fetch()` to external domains. Inline everything.

4. **Bookmarklets must be single-line.** Strip all `//` comments (only full-line comments, not mid-line), then collapse all whitespace to single spaces.

5. **Test with a minimal bookmarklet first.** Before deploying the full script, test with `javascript:alert('test')` and then `javascript:void((function(){var d=document.createElement('div');d.style='position:fixed;top:0;right:0;width:200px;height:100px;background:red;z-index:99999';d.textContent='works';document.body.appendChild(d)})())` to confirm DOM injection works.

6. **Always check F12 Console for errors.** "Nothing happens" almost always means there's an error being swallowed. Check Console immediately.

### Bookmarklet build checklist:
- [ ] No `//` comments (they break single-line)
- [ ] No `innerHTML` assignments (blocked by Trusted Types)
- [ ] No external resource loading (blocked by CSP)
- [ ] Collapsed to single line with no newlines
- [ ] Validated with `new Function(code)` before packaging
- [ ] Tested with minimal DOM injection bookmarklet first

---

## Phase 2 Mistakes (CSP bypass + scraper fixes)

### 7. `about:blank` popup inherits LinkedIn's CSP
- **What we did**: Opened a popup to `about:blank` and built the full UI inside it, including `fetch()` calls to the Cloudflare Worker.
- **Why it failed**: `about:blank` inherits the opener page's origin and CSP. Since the popup was opened from LinkedIn, the fetch to `warm-intro.jeremyhuynh42.workers.dev` was still blocked by LinkedIn's `connect-src` CSP directive.
- **Error**: `Failed to fetch` in the popup.
- **Time wasted**: ~20 min trying multiple popup approaches.

### 8. `doc.write()` blocked in popup
- **What we did**: Tried using `document.write()` to write HTML into the popup window.
- **Why it failed**: `document.write()` is also blocked by LinkedIn's CSP / Trusted Types.
- **Result**: Blank popup, nothing rendered.
- **Time wasted**: ~5 min.

### 9. Bookmarklet `void()` wrapper had trailing semicolon
- **What we did**: Built the bookmarklet as `javascript:void((function(){...})();)`.
- **Why it failed**: The `;` before the closing `)` of `void()` is invalid syntax. `void()` expects an expression, and a semicolon terminates a statement, not an expression.
- **Error**: `Unexpected token ';'` in Console.
- **Fix**: Strip trailing semicolons before wrapping in `void()`. Correct: `javascript:void((function(){...})())`.
- **Time wasted**: ~10 min.

### 10. `window.open()` reuses existing popup window
- **What we did**: Opened the popup with `window.open(url, "WarmIntro", ...)`. When testing a new URL, called `window.open` again with the same window name.
- **Why it failed**: The browser reuses the existing popup window with the same name instead of navigating to the new URL. The old content (showing the error) stayed on screen.
- **Fix**: Close the popup window before opening a new one. Users should close the popup between profile switches.
- **Time wasted**: ~10 min.

### 11. LinkedIn removed `h1` tags — selectors broke
- **What we did**: Scraped the profile name with `document.querySelector("h1.text-heading-xlarge")` and headline with `div.text-body-medium`.
- **Why it failed**: LinkedIn redesigned their DOM. Names are now in `h2` elements with hashed CSS class names (e.g., `h2.c9b4ed2d`). No `h1` tags exist on profile pages anymore. All old selectors returned `null`.
- **Result**: Popup showed "Unknown" for name and blank title.
- **Fix**: Use `document.title.split(" | LinkedIn")[0]` for the name (very stable). For the headline, iterate through `<p>` elements and match by content patterns (job title keywords like "at", "@", "CEO", "Engineer", etc.).
- **Lesson**: Never rely on CSS class names on sites that use hashed/obfuscated classes. They change every deployment. Use structural patterns or page metadata instead.
- **Time wasted**: ~15 min.

### 12. Curly quotes from chat break Console paste
- **What we did**: Copied JS test snippets from the chat conversation and pasted into F12 Console.
- **Why it failed**: Chat platforms convert straight quotes (`"`) to curly/smart quotes (`""`), which are not valid JS syntax.
- **Error**: `Unexpected token` in Console.
- **Fix**: Write test snippets to `.txt` files and have the user copy from Notepad, which preserves straight quotes.
- **Lesson**: Never ask users to copy code from a chat window into a console. Always provide a file to copy from.
- **Time wasted**: ~10 min across multiple attempts.

## The Final Architecture

The solution that works splits the app into two parts:

1. **Bookmarklet (runs on LinkedIn)**: Minimal scraper only. Reads `document.title` for the name, scans `<p>` elements for the headline, then opens a popup to the hosted page with data in the URL hash. No UI, no fetch, no innerHTML — nothing that CSP can block.

2. **Hosted page on Cloudflare Pages (`warm-intro-assets.pages.dev`)**: Full standalone HTML with embedded CSS and JS. Reads scraped data from `window.location.hash`. Handles setup, form UI, API calls to the Worker, and email display. Since it runs on our own domain, there are no CSP restrictions.

## Updated Rules

### Architecture rule for bookmarklets on CSP-heavy sites:
- **Keep the bookmarklet as small as possible.** It should only scrape data and hand off to a hosted page. No UI, no API calls, no DOM building.
- **Host the real app on your own domain.** Pass data via URL hash (`#encoded-data`) so it never hits the server.
- **`about:blank` popups don't help.** They inherit the opener's CSP. Always open a real URL on your own domain.

### Scraping rules for LinkedIn:
- **Don't use CSS class selectors.** LinkedIn uses hashed class names that change frequently.
- **Use `document.title` for the profile name.** Format is always `"Name | LinkedIn"`.
- **Use content-based matching for other fields.** Scan elements and match by text patterns rather than class names.
- **Test scraping in Console before building the bookmarklet.** Write a test snippet to a `.txt` file and have the user paste from Notepad.

### Debugging rules:
- **Always provide test code as files, not chat text.** Curly quotes from chat break JS.
- **Close popup windows between tests.** `window.open` with the same name reuses the old window.
- **Don't wrap expressions with trailing semicolons in `void()`.** Strip semicolons before wrapping.

### Updated build checklist:
- [ ] No `//` comments (they break single-line)
- [ ] No `innerHTML` assignments (blocked by Trusted Types)
- [ ] No external resource loading (blocked by CSP)
- [ ] No `fetch()` calls (blocked by CSP connect-src)
- [ ] No `document.write()` (blocked by Trusted Types)
- [ ] No trailing semicolon before `void()` closing paren
- [ ] Collapsed to single line with no newlines
- [ ] Validated with `new Function(code)` before packaging
- [ ] Tested scraper output in Console (via .txt file) before building bookmarklet
- [ ] Tested popup opens to correct URL with hash data
- [ ] Name scraped from `document.title`, not DOM selectors
