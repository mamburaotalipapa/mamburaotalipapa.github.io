Karen's FreshPalengke — v45.79

Base: v45.78 Complete Project

Changes:
1. Backend now resolves each order line against the current product catalog and selected selling option. It uses the catalog name, emoji and price, and rejects stale/tampered prices before accepting an order. This prevents the browser from setting an arbitrary product price and avoids accepting a GCash order amount that differs from the current catalog.
2. Backend validates order type as Delivery or Store pickup only.
3. Checkout drawer lists only delivery areas currently marked Active in Store Settings. If no area is active, Delivery has no selectable barangay and Store Pickup remains available.
4. Buy Again uses the current catalog selling-option price and current product details. Unavailable products/options are skipped and reported; changed prices are surfaced to the customer.
5. Returning from checkout product recommendations returns to the same checkout drawer instead of the older checkout renderer.
6. Updated app shell cache, HTML application version and backend health version to v45.79.

Preserved:
- Existing products, categories, inventory, orders, customer accounts, settings, images and other project features/data.
- No authentication gate added to the admin backend.
- Existing COD, GCash, voucher, delivery-fee and pickup workflows.

Validation:
- `node --check backend/server.js`: passed.
- Extracted inline JavaScript from index.html and `node --check`: passed.
- Full API/browser integration tests were not run because the supplied backend/node_modules directory contains empty package folders (including express and dotenv). Run `npm install` in the backend directory before live testing.
