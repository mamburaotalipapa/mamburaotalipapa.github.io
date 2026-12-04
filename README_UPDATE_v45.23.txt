Karen's FreshPalengke v45.23 — Phase 6 (Part 1): Rider Assignment

- Replaced the Delivery tab's demo-only rider placeholder with a delivery-order list showing customer, address, status, and assigned rider.
- Added Assign rider / Change rider action for each delivery order.
- Rider name is saved to the existing backend order record through an authenticated admin API route.
- Added delivery summary counts, including active deliveries and active orders without an assigned rider.
- Existing order status updates remain available. No customer-facing checkout or payment behavior was changed.

Not included yet: editable delivery fees, minimum order, service barangays, and customer-facing live tracking. These remain later parts of Phase 6.

Validation: ZIP integrity and JavaScript syntax checks only; not browser end-to-end tested.
