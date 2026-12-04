Karen's FreshPalengke — v45.32
PWA cache freshness and live-data update

- Bumped the service-worker cache release so updated app files are downloaded on the next successful visit.
- Kept network-first behavior for app pages and static files, with cached app-shell fallback when offline.
- Excluded all /api/ requests, health, webhook and GCash payment routes from service-worker caching. Live catalog, settings, orders and tracking therefore cannot be served from an old service-worker API cache.
- Added no-cache response headers for HTML, the service worker and web manifest so browsers check for updated versions.
- Preserved offline app-shell support and existing local catalog fallback; while offline, the app can only show the last locally available catalog until it reconnects.
- No checkout, payment, inventory, order, admin UI or authentication behavior intentionally changed.
