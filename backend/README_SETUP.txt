KAREN’S FRESHPALENGKE v9.0 — LOCAL + EXISTING FIREBASE

LOCAL APP
- Frontend and Node.js backend run on this computer at http://localhost:3000/.
- Firestore remains the cloud database. Internet is required for Firestore access.
- The backend uses Firebase Admin SDK with the existing project ID: mamburaotalipapa.
- No new Firebase project or database is created by this setup.

REQUIREMENTS
- Node.js 18 or newer
- Internet connection
- A valid, private Firebase Admin service-account JSON key for project mamburaotalipapa

SETUP
1. Open this backend folder in a terminal.
2. Run: npm install
3. Copy .env.example to .env.
4. Set FIREBASE_SERVICE_ACCOUNT_PATH in backend/.env to the full path of your
   valid service-account JSON file. Keep that file OUTSIDE this project folder.
5. Confirm FIREBASE_PROJECT_ID=mamburaotalipapa.
6. Set a unique ADMIN_PASSWORD in backend/.env (at least 12 characters).
7. Run: npm run check
8. Run: npm start
9. Open http://localhost:3000/ and check http://localhost:3000/health.
   A successful response should show "firestore":"connected".

IMPORTANT FIREBASE NOTES
- The browser does not connect directly to Firebase. Website requests go to
  this local Node.js backend, which accesses Firestore using Firebase Admin.
- The root firebase-config.js is intentionally unconfigured and is not needed
  for this server-mediated architecture. Do not put service-account secrets in
  browser JavaScript.
- A previous service-account key was shared during troubleshooting. For safety,
  revoke that exposed key in Google Cloud/Firebase and create a fresh key. Do not
  send the new key in chat. Save it privately on your computer and point the
  .env path to it.
- Do not run any migration script unless separately reviewed and approved.
- This setup does not automatically copy local JSON files into Firestore.
- backend/data contains local JSON recovery/mirror files. Keep them intact.
- Keep backend/.env and the service-account JSON private. Never commit or share
  them. Back up the project before updates.

PAYMENTS
Manual GCash reference verification is used. Customers enter the reference
number during checkout; the store verifies the actual transaction and marks
payment status. No external chat integration or tunnel is required.
