# Pilot Readiness Checklist

Use this list before giving access to 5 pilot users.

## Blockers (fix before pilot)

- [ ] Worker access control is added (origin allowlist + client auth token/signature).
- [ ] Worker rate limiting is enabled.
- [ ] UI rendering no longer injects untrusted values via raw `innerHTML`.
- [ ] All dynamic text inserted into DOM is escaped or assigned with `textContent`.
- [ ] Claude response parsing is schema-validated, not regex-only extraction.
- [ ] LinkedIn scraper has resilient fallbacks and graceful empty-state handling.
- [ ] Gmail compose flow handles long URLs with copy-paste fallback.

## High Priority Quality

- [ ] Better worker error normalization (do not expose raw internal errors to client).
- [ ] Require LinkedIn profile URL pattern (`/in/`, `/pub/`) before running scraper.
- [ ] Add `rel="noopener noreferrer"` on outbound `target="_blank"` links.
- [ ] Add email format validation for connector email before building Gmail URL.

## Usability

- [ ] Let users manually edit scraped target name/title/company when scrape is incomplete.
- [ ] Add clear status text when scrape returns empty fields.
- [ ] Keep first-run setup under 60 seconds and test with a non-technical user.
- [ ] Provide a one-page quickstart for pilot users with screenshots.

## Test Matrix (minimum)

- [ ] Chrome latest on Windows.
- [ ] Chrome latest on macOS.
- [ ] LinkedIn profile with full About section.
- [ ] LinkedIn profile with missing About section.
- [ ] Long generated body (URL length stress test).
- [ ] Worker unavailable or returns non-JSON error.

## Sign-off

- Owner:
- Date:
- Worker URL:
- Hosted script URL:
- Notes: