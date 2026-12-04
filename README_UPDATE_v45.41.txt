Karen’s FreshPalengke v45.41 — Update Notes

- Removed the old chat webhook, referral/claim-code handlers, chat-only GCash payment page, Meta configuration, and related legacy documentation.
- Removed the tunnel-only setup requirement. Public HTTPS hosting is still required for a live website; a future merchant webhook can use the hosting provider’s HTTPS endpoint.
- Preserved the existing manual GCash reference checkout and admin verification flow. COD/Pickup and configured Bank Transfer remain unchanged. No PayMongo integration was present in the v45.40 base and none was added.
- Expanded the catalog to 10 palengke-focused categories.
- Added common product placeholders as unavailable, with no invented prices or stock. Admin can add selling options/prices and activate them.
- Preserved existing product records, prices, stock, photos, orders, and existing website functionality.
