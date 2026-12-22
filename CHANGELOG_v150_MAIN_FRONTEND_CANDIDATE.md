# Mamburao Talipapa MAIN Frontend v150 Candidate

## Theme rotation regression fix
- Replaced the fixed 15-second theme poll with scheduling based on the API's authoritative `themeNextChangeAt` and `themeServerTime` values. This prevents the frontend from skipping a theme when the rotation interval is shorter than the old polling interval.
- Kept a 2-second fallback refresh for manual mode, missing schedule metadata, and recovery after request errors.
- Theme sync pauses while the tab is hidden and immediately refreshes when the visitor returns; overlapping theme requests are prevented.
- All three theme IDs remain supported: `fresh-market`, `modern-grocery`, and `palengke-classic`.

## Initial theme flash fix
- Saves the last server-confirmed theme locally for immediate first-paint styling on the next visit.
- Starts a first-paint guard in the document head and keeps the page body hidden until the authoritative public theme setting has been fetched, so neither the old green storefront nor stale cached theme can flash before the current theme is applied.
- Applies the server-confirmed theme before revealing the page and updates the local last-known theme for subsequent visits. If the API is unavailable, the guard releases after a maximum 1.6-second fallback using the last-known theme. No “Sinusuri ang bersyon” message or version-check overlay is restored.
- Theme previews in Admin are not persisted as the visitor's active theme.

## PWA
- Bumped service-worker cache to `mamburao-talipapa-v53` and app-shell check token to `v26`.
- Updated manifest and service-worker registration cache-busting versions to v150.
- Preserved network-first app-shell fetching and API network bypass.

## Preserved
- No checkout, payment, order, inventory, account, catalog, product, or database logic changed in the frontend.
- No live MAIN deployment performed.
