Karen's FreshPalengke v45.73

Changes based on v45.72:
- Corrected the three-step Paano Umorder section: removed Maya because the checkout currently supports COD and GCash only.
- Updated application, service-worker cache, and backend health version to v45.73.

Audit findings:
- COD and GCash are available in checkout. Maya is not implemented in the current checkout or backend.
- GCash checkout requires a transaction reference and creates orders with Pending Verification status.
- Backend supports marking electronic payment orders as Pending Verification or Paid; cash orders as Unpaid or Paid.
- Product image fallback hides broken images without displaying large ALT text.
- Admin link is in the footer; Admin Backend includes a 'Bumalik sa Tindahan' button.
- Delivery areas and fees are configurable in store settings. Current saved areas include Payompon, Barangay 1–8, Tayamaan, and GCFI, with ₱0 fees.

Not changed:
- The footer still says 'Demo prototype — sample products, prices at orders.' Keep this notice until the owner confirms the catalog, prices, and order data are production-ready.
- No payment provider connection, production hosting, live payment, or end-to-end customer transaction was tested in this local source audit.
