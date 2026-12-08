Karen’s FreshPalengke v45.76

Customer account improvements:
- Added server-persisted saved delivery addresses to registered customer profiles (up to 10).
- Saved account addresses are made available in the existing checkout saved-address picker on that device after account login.
- Wishlist is now synchronized to the registered customer account and restored after login on another device. Existing local wishlist items are migrated when creating a new account if its server wishlist is empty.
- Added a customer notification center with unread/read state and server-side persistence.
- Notifications are created for registered customers when an order is placed, its order status changes, its payment status changes, or it is cancelled.
- Guest checkout and guest-local saved addresses remain available.

Important notes:
- These features require the FreshPalengke backend to be running and accessible; opening index.html directly will not access account APIs.
- Existing account sessions remain in-memory and expire on backend restart, so customers may need to log in again.
- Notifications are in-app only; no SMS, email, browser push, or Messenger notifications are sent.
- Saved addresses are for delivery checkout. Customers should verify the selected address before placing an order.
- This update does not add OTP verification or change the existing admin access model.

Validation performed:
- Backend JavaScript syntax check.
- Frontend inline JavaScript syntax check.
- ZIP integrity check.
- Isolated local API integration test passed: registration, authenticated profile retrieval/update, saved-address persistence, wishlist persistence, and notification read endpoint.
