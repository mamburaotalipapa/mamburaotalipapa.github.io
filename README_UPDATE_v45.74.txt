Karen’s FreshPalengke v45.74

Changes:
- Moved the PWA install action from the bottom of the page into the hero area for better visibility. It is hidden when the app is already running in standalone/installed mode.
- Consolidated checkout instructions into one optional “Bilin o Karagdagang Note” field under Delivery Information. Removed the duplicate note field under Payment Method and stopped treating notes as part of the street address.
- Added customer registration and password login using mobile number + password. Passwords are stored using Node.js scrypt hashes; the backend never stores plaintext passwords. Guest checkout remains available.
- Added customer account storage file backend/data/customer-accounts.json.

Important limitations:
- Customer auth sessions are in-memory and will end when the backend restarts.
- Registered accounts currently establish identity/login, while order-history lookup retains the existing phone-number lookup flow; this update does not yet bind historical guest orders to authenticated customer IDs.
- PWA installation requires the site to be served over HTTPS (or localhost for testing); opening index.html directly as file:// cannot install a PWA.
- Live payment, deployment and real-device tests are not claimed.
