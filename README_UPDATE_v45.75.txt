Karen’s FreshPalengke v45.75

Changes:
- Orders placed while a customer is logged in are now linked to that registered account's unique customer ID on the server.
- The checkout request includes the authenticated customer session token. The backend checks that the checkout mobile number matches the registered account mobile number before accepting the order.
- Registered customer order history is retrieved using the authenticated account ID, not a phone-number lookup. Only that account's linked orders are returned.
- Registered order cancellation also checks the authenticated account ID. Guest order history and cancellation continue to use the guest phone-number flow, but cannot access/cancel orders linked to registered accounts.
- Existing guest checkout remains available. Logged-in customer name and mobile number are prefilled in checkout.

Important limitations:
- Orders placed before registration or before this update remain guest orders and are not automatically claimed by a new account. They remain available through guest phone-number lookup. This avoids letting someone claim another person's older orders without phone/OTP verification.
- Customer sessions remain in-memory and are cleared if the backend restarts; customers must log in again after a restart.
- Registration still does not use OTP verification. A customer should only register a mobile number they control.
- Live deployment, real payment and real-device testing are not claimed.
