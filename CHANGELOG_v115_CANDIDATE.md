# Mamburao Talipapa v115 MAIN Frontend Candidate

## Automatic updates and performance
- Removed the blocking startup gate that hid the storefront while waiting for settings/catalog requests. The storefront now renders immediately from its available local/app-shell state while current data synchronizes in the background.
- Removed the visible “Sinusuri ang pinakabagong bersyon at impormasyon ng tindahan…” startup message and its retry overlay.
- Preserved live storefront EventSource updates and the 30-second background refresh for products, public settings, banners, product images, and backend orders.
- Added a shared in-flight guard so live events, visibility changes, reconnects, and the periodic refresh do not launch overlapping full refresh batches.
- Reduced the separate automatic theme-settings polling interval from 2 seconds to 15 seconds; background theme synchronization remains active.
- Kept service-worker update checks, network-first app-shell fetching, and safe non-forced page reload behavior. Bumped the service-worker script URL and cache version so browsers can detect and install the new worker without users clearing cookies/cache.
- Applied the same startup/live-refresh changes to both root `index.html` and `frontend/index.html`.

## Safety
- No API, database, checkout, payment, inventory, customer account, or order logic changed.
- No live MAIN deployment or database operation was performed.
