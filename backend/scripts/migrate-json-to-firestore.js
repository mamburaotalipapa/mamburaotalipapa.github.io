// Safe, repeatable v6 JSON -> Firestore migration. Defaults to dry-run; writes only with --apply.
// Existing JSON files are never modified or deleted. Run from backend/: node scripts/migrate-json-to-firestore.js [--apply]
const fs = require('fs');
const path = require('path');
const { getFirebaseAdmin } = require('../firebase-admin-init');
const DATA = path.join(__dirname, '..', 'data');
const apply = process.argv.includes('--apply');
const collections = [
  ['products.json', 'products', x => String(x.id)],
  ['categories.json', 'categories', x => String(x.name || x.id)],
  ['orders.json', 'orders', x => String(x.id)],
  ['reviews.json', 'reviews', x => String(x.id)],
  ['inventory-movements.json', 'inventoryMovements', x => String(x.id)],
  ['riders.json', 'riders', x => String(x.id)],
  ['promotions.json', 'promotions', x => String(x.id || x.code)],
  ['customer-accounts.json', 'customers', x => String(x.id)]
];
(async () => {
  const db = getFirebaseAdmin().firestore();
  let total = 0;
  for (const [file, collection, keyOf] of collections) {
    const filePath = path.join(DATA, file);
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const rows = Array.isArray(raw) ? raw : Object.entries(raw || {}).map(([id, value]) => ({ id, ...value }));
    const valid = rows.filter(x => x && typeof x === 'object' && keyOf(x) && keyOf(x) !== 'undefined');
    console.log(`${collection}: ${valid.length} records${apply ? ' (writing)' : ' (dry-run)'}`);
    total += valid.length;
    if (!apply) continue;
    // Chunk below Firestore's 500-write batch limit.
    for (let i = 0; i < valid.length; i += 400) {
      const batch = db.batch();
      for (const row of valid.slice(i, i + 400)) {
        const id = keyOf(row).replaceAll('/', '_').slice(0, 1400);
        batch.set(db.collection(collection).doc(id), row, { merge: false });
      }
      await batch.commit();
    }
  }
  console.log(`Total records: ${total}`);
  console.log(apply ? 'Migration complete. Source JSON files were preserved.' : 'DRY RUN ONLY. Add --apply after reviewing the counts and creating a backup.');
})().catch(err => { console.error(err); process.exit(1); });
