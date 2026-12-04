Karen's FreshPalengke v45.65

Changes from v45.64:
- Updated the top cart control to show the palengke-style 🧺 Bayong label and item count.
- Clarified the two customer paths in Aking Account: Guest Checkout (no registration required) and order-history lookup using the mobile number used at checkout.
- Added mobile-number validation before loading order history.
- Clearly disclosed that the current mobile-number lookup is not yet a password- or OTP-verified customer login.
- Preserved existing checkout, payment, order tracking, backend and admin functions.
- Repaired the malformed service-worker cache declaration and advanced the cache to v45.65.

Validation performed: JavaScript syntax checks, service worker syntax check, backend syntax check, and ZIP integrity. Live checkout and real-device browser testing have not been performed.
