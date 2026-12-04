KAREN'S FRESHPALENGKE v45.46 — ORDER CONFIRMATION & VIEW RECEIPT FIX

Base: v45.45. Reference: Ultimate Talipapa source App.tsx and ReceiptModal.tsx.

Changes:
- Post-order confirmation now shows the order number and total.
- Confirmation presents two separate actions: “Tingnan ang Resibo” and “Sundan ang Order”.
- “Tingnan ang Resibo” opens a separate receipt modal instead of displaying the receipt immediately on the confirmation screen.
- The receipt modal displays store name, order number/date, customer/contact/address, purchased items, quantities, unit prices, line amounts, subtotal, delivery fee, total, payment method/status, order status, and payment reference when present.
- The receipt modal has separate Print and Close actions. Printing is optional and only happens when the customer taps “I-print ang Resibo”.
- Cash, GCash, and Bank Transfer confirmation paths continue to use the same confirmation-and-receipt flow; existing payment handling is unchanged.

Preserved: v45.45 Bayong/checkout, existing order API, COD/Pickup, manual GCash, configured Bank Transfer, recommendations, recipes, reviews, and original store banner.

Validation: inline JavaScript syntax, backend JavaScript syntax, and ZIP integrity checked. A live browser/device end-to-end order test has not been performed in this build.
