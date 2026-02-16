# Warm Intro Extension Dev Setup

Use this for fast A/B testing without re-dragging bookmarklets.

## Load Once

1. Open `chrome://extensions`.
2. Turn on `Developer mode`.
3. Click `Load unpacked`.
4. Select this folder: `.../LIQHA/linkedin`.
5. Pin the extension icon if needed.

## Daily Test Loop

1. Edit `linkedin/warm-intro.js` or popup assets.
2. Go to `chrome://extensions` and click `Reload` on `Warm Intro (Dev)`.
3. Open a LinkedIn profile tab.
4. Click the Warm Intro extension icon.

## Notes

- This extension injects `linkedin/warm-intro.js` directly.
- If you only changed popup UI (`warm-intro-assets/index.html`), extension reload is optional; a deploy/refresh is enough.
- If you changed `warm-intro.js`, extension reload is required before testing.
