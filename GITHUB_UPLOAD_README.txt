GITHUB UPLOAD — IMPORTANT

Upload the CONTENTS of this folder (not the enclosing folder) to the existing
PRIVATE repository named mamburaotalipapa.

Before committing, inspect the pending file list. It must NOT contain:
- firebase-service-account.json or any service-account JSON
- .env files
- backend/data/orders.json
- backend/data/customer-accounts.json
- backend/data/customer-sessions.json
- store-settings.json or any customer/order backup

The only seed JSON files in this package are:
- backend/seed-data/products.json
- backend/seed-data/categories.json

Keep the GitHub repository PRIVATE. Do not upload private full-project ZIPs.
After upload, Render will deploy the Node backend from render.yaml. Set the two
private environment variables in Render before allowing real customer orders.
