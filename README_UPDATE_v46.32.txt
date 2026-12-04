FreshPalengke v46.32

Focused fix for unexpected return to the Android/PWA launch splash screen while selecting a product or adding it to the Bayong.

- Service worker no longer calls skipWaiting() during installation.
- Service worker no longer calls clients.claim() to take over already-open app pages.
- Removed the forced immediate reg.update() check on every page load.
- A newly installed app-shell worker now waits until the existing app session has ended before activation, reducing mid-session takeover/restart risk.
- Preserves v46.31 product selection behavior and the working Add to Cart logic.

No changes to product data, prices, stock rules, cart calculations, checkout, or payment integration.
Base: v46.31.
