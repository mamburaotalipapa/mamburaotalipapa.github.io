Karen's FreshPalengke v45.77

Updates from v45.76:
- Added Confirm Password field and matching validation in customer registration (frontend and backend).
- Enabled customer voucher redemption at checkout. The backend revalidates active voucher, minimum spend and discount before saving an order.
- Added real Excel .xlsx export for non-cancelled order records in Admin > Sales Reports, alongside existing CSV export.
- Order records and receipts include voucher code and discount.

Testing: JavaScript syntax, backend syntax, voucher validation and XLSX archive structure checked locally. Actual live customer payment and mobile deployment still require testing on the deployed site.
