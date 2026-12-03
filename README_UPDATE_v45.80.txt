Karen’s FreshPalengke v45.80 — Homepage improvements

- Added actual homepage containers for Best Sellers and admin-managed homepage recommendations.
- Best Sellers now comes from backend sales data and counts only completed, paid orders; no fixed sample product IDs.
- Customer reviews now use shared backend storage (backend/data/reviews.json). Public customers can submit pending reviews; approved reviews are shared across devices; admin can approve/reject.
- Removed the demo-prototype disclaimer from the public footer and replaced it with a store-branded closing line.
- Existing layout, colors, navigation, and core storefront design were preserved.

Testing: syntax and ZIP integrity checks are run at packaging. Actual live-browser visual testing and production API testing remain to be completed on the owner’s server.
