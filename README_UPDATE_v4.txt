Karen's FreshPalengke v4 – Controlled Android Catalog Refresh Test

Base: v1 (restored from v46.34 as the clean baseline).

Only functional change in this test:
- The 30-second central catalog refresh still runs.
- It now compares the received products and categories with the current in-memory catalog.
- The main product grid and home recommendations are re-rendered only when products or categories actually changed.
- Store categories are re-rendered only when categories changed.
- Best Sellers refresh behavior is retained.

Purpose:
Isolate whether replacing the product-card DOM during unchanged periodic catalog checks contributes to the Android product-image area expanding while scrolling.

No product image CSS, image markup, lazy-loading settings, layout, payment flow, checkout, or other features were intentionally changed.

Please test on the same Android phone and in the same way as before: open the store, scroll down through All Products, then scroll back up. This is a diagnostic test, not yet a confirmed permanent fix.
