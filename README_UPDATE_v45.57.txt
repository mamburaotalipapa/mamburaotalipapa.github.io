Karen’s FreshPalengke v45.57

Changes:
- Added customer Account entry in the store header.
- Account retrieves saved orders by the mobile number used at checkout.
- Each saved order has a Resibo button; receipt details are fetched from persistent backend order records and can be reopened after closing confirmation.
- Existing receipt layout and receipt rendering are reused.
- Default delivery areas in Admin are Active: Barangay Payompon, Barangay 1–8, Barangay Tayamaan, and GCFI. Existing per-area fees are preserved.

Customer account lookup is protected by exact mobile-number matching and rate limiting. It does not add a password or Google sign-in requirement.
