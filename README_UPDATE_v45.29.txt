Karen's FreshPalengke v45.29
Order Tracking + Checkout Payment Selection Fix

- Fixed payment-card selection so customer-entered checkout fields remain intact when choosing GCash, COD, or Bank Transfer.
- Added a working customer order-tracking lookup using order number plus the mobile number used at checkout.
- Added tracking access to COD, GCash, and Bank Transfer order confirmations.
- Tracking shows order progress, payment status, and assigned rider when available.
- Public tracking returns limited order information only; it does not expose address, items, or order totals.
- Added basic per-IP attempt throttling to the tracking endpoint.
- Kept the existing password-free admin setup unchanged.

Checks: JavaScript syntax and ZIP integrity. Browser end-to-end testing remains required.
