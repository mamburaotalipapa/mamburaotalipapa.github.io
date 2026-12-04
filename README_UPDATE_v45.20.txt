Karen's FreshPalengke v45.20

Fixes based on v45.19 feedback:
- Delivery tab now lists all orders whose checkout type is Delivery, including completed and cancelled orders in a separate section. Matching is case-insensitive and ignores surrounding spaces.
- COD / cash-on-delivery orders now have a Mark as Paid action after cash is received, with confirmation. Paid COD orders can be returned to Unpaid.
- GCash orders retain Pending Verification / Paid controls.
- Backend payment-status validation now supports Paid and Unpaid for cash orders while retaining Pending Verification / Paid for GCash.
- Service worker cache query updated to v40.

Validation performed: ZIP integrity and JavaScript syntax checks. Not browser end-to-end tested.
