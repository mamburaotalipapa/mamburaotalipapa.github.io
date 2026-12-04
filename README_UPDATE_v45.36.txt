Karen’s FreshPalengke — v45.37

Checkout validation repair based on v45.35.

- Restored the missing global validateCustomerName() helper.
- Added the missing validatePHMobile() and normalizePHMobile() helpers used by checkout submission.
- Added validateDeliveryAddress() for required street address and delivery-instruction length checks.
- Philippine mobile numbers accept 09XXXXXXXXX and +639XXXXXXXXX / 639XXXXXXXXX formats and normalize to 09XXXXXXXXX.
- Preserved the existing order API, payment methods, guest checkout, delivery-fee logic, confirmation flow, and backend.
- Bumped Service Worker cache and registration query to v45.37 so clients fetch the corrected app shell.

Validation performed: inline JavaScript syntax, helper behavior tests, ZIP integrity. No real-browser or live-server end-to-end test has been performed.
