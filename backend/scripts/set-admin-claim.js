// One-time admin bootstrap. Only run for an owner-controlled Firebase Auth UID.
// Usage: node scripts/set-admin-claim.js <firebase-auth-uid>
const { getFirebaseAdmin } = require('../firebase-admin-init');
(async () => {
  const uid = String(process.argv[2] || '').trim();
  if (!uid) throw new Error('Provide the exact Firebase Auth UID.');
  const admin = getFirebaseAdmin();
  await admin.auth().setCustomUserClaims(uid, { admin: true });
  console.log(`Admin claim assigned to UID ${uid}. Sign out and sign in again to refresh the ID token.`);
})().catch(err => { console.error(err); process.exit(1); });
