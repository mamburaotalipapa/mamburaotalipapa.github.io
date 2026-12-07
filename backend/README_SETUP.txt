KAREN’S FRESHPALENGKE — BACKEND SETUP

1. Install Node.js 18 or newer.
2. Open a terminal in this backend folder.
3. Run: npm install
4. Copy .env.example to .env if you need to change PORT.
5. Run: npm start

The current website uses manual GCash reference verification. Customers enter the GCash reference number during checkout; an admin verifies the actual transaction and marks the order Paid. No external chat integration or tunnel is required.

For a public website, deploy the frontend and backend on a host that supports Node.js, persistent writable storage for backend/data and uploads/product-images, and HTTPS. A future GCash Merchant integration may require public HTTPS webhook endpoints, but does not inherently require a separate tunnel service.


ADMIN SECURITY (v9.0)
- Configure ADMIN_PASSWORD on the backend only. Use a unique password with at least 12 characters.
- For local use, add ADMIN_PASSWORD=<your password> to backend/.env, then restart the backend.
- For production, configure ADMIN_PASSWORD as a private environment secret in the Node.js host and use HTTPS.
- Never add the admin password or backend/.env to the public GitHub repository. See README_ADMIN_SECURITY_v9.txt.
