Karen's FreshPalengke v45.78

This release completes the remaining Admin features identified in the comparison with the original Ultimate Talipapa source, adapted to the existing FreshPalengke single-store backend.

Admin / Order Management
- Added order editing for order status and payment status, including Failed and Refunded payment states and Refunded order status.
- Added weight / actual amount adjustment (positive or negative), with automatic recalculation of the order total.
- Added weight adjustment notes, customer-visible status notes, and per-order estimated delivery text.
- Customer tracking, account order history, and receipts can display the relevant updates and weight adjustment.
- Refund status does not automatically restore inventory; stock restoration remains tied to cancellation because a refund does not necessarily mean returned goods.

Homepage Promotions
- Added editable homepage promo banner fields: badge, title, subtitle, CTA label, optional category filter, and active toggle.
- Banner settings are saved in the existing store-settings JSON and delivered through the public settings endpoint.

Admin Source Backup
- Added Download Source ZIP in Admin > Sales Reports.
- The generated ZIP includes project source and static assets while excluding backend data, uploads, node_modules, and .env secrets.

Versioning
- Frontend, service worker cache, backend health endpoint, and backend startup log updated to v45.78.

Checks performed
- Node backend syntax check.
- Inline frontend JavaScript syntax check.
- Local API integration checks for banner persistence, order amount adjustment, status note / ETA, Refunded order state, Refunded payment state, and source ZIP validity.
- ZIP integrity check.

Not tested against a deployed production website or actual customer payments. The existing admin endpoint remains accessible without a password as previously requested; deploy only in an appropriately controlled environment.
