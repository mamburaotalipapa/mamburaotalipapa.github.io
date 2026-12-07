KAREN'S FRESHPALENGKE v9.0 — GITHUB PAGES FRONTEND PACKAGE

This package contains the static storefront and the two public catalog files only:
- backend/data/products.json
- backend/data/categories.json

PRIVATE DATA EXCLUDED:
- Orders and customer phone/address details
- Customer accounts and sessions
- Inventory movement history
- Store settings, riders, promotions, reviews and other backend records
- Backend .env, Firebase service-account credentials, and Node backend source

IMPORTANT — NOT YET A COMPLETE LIVE DEPLOYMENT:
The current frontend calls relative /api/... endpoints for checkout, customer accounts,
order tracking, reviews, product images and admin functions. GitHub Pages cannot run
these Node.js API routes. The existing code has no verified external backend URL or
cross-origin session configuration in this package. The static catalog can be displayed,
but checkout/admin/account workflows will not work on GitHub Pages by itself.

Before declaring the GitHub Pages site live, the backend must be routed through the same
origin (recommended reverse proxy/custom-domain setup) OR the frontend/backend must be
explicitly configured for cross-origin API calls, CORS, HTTPS and secure cookies, then
end-to-end tested. Do not assume that uploading these files alone completes deployment.

Deployment: upload the CONTENTS of this folder to the root of the existing GitHub Pages
repository (for the mamburaotalipapa.github.io root-site repository). Keep the private
backend package and all private JSON records out of the public repository.
