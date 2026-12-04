Karen’s FreshPalengke v45.47 – Order Confirmation, Receipt & Tracking refinement

Changes:
- Reworked successful-order confirmation to follow the supplied Ultimate Talipapa screen structure: success icon, order number, total, save/screenshot instruction, and separate “Sundan ang Order” / “Tingnan ang Resibo” actions.
- Rebuilt customer receipt modal to show store heading/location, order number/date, customer and address panel, item/qty/amount table, subtotal, delivery fee, total, payment method/status, reference and order status. Printing is available from inside the receipt modal.
- Rebuilt tracking lookup around a single Order Number field and “Hanapin” button, with order summary, payment status, current status, estimated delivery, progress bar and order history.
- Added server-side rate-limited customer tracking endpoint by order number. It returns only customer-safe tracking fields.
- New orders now start a status history; admin status changes append timestamped events.
- Existing payment methods and current order records are preserved.

Version: v45.47 (ZIP folder, backend health endpoint, server startup message and offline shell notice).
