FRESHPALENGKE INVENTORY — v45.7

ADMIN INVENTORY
Open Admin → Inventory. Each product supports:
- Stock in: add received/restocked quantity.
- Stock out: record non-wastage stock removal.
- Set: replace the current on-hand count after a physical count.
- Wastage: record spoiled/damaged quantity.

Every saved movement updates backend/data/products.json and appends an audit record to backend/data/inventory-movements.json. The latest 200 records are shown in the dashboard; the server retains up to 10,000 records.

UNITS AND REORDER LEVEL
Open Admin → Products → Edit. Set a stock unit such as kg, pcs, pack, bottle, or another unit appropriate for that product. Set the low-stock/reorder threshold. Existing default units are suggestions only; verify them against actual store practice.

SHARED CATALOG MIGRATION
At the first successful admin session after installing v45.7, the project checks whether the server catalog has been initialized. If not, it migrates the existing local browser product list (if available) to the server once. Do not clear fpLocalProducts in the browser before this first admin login if you need to preserve existing edits. After migration, the server catalog is the shared source of truth.

BACKUP
Back up backend/data/products.json, backend/data/categories.json, backend/data/catalog-meta.json, backend/data/inventory-movements.json, backend/data/orders.json, backend/.env, and uploads/product-images.
