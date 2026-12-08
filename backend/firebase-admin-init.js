// Server-only Firebase Admin SDK bootstrap. Never expose service-account JSON to the browser.
const admin = require('firebase-admin');
function getFirebaseAdmin() {
  if (admin.apps.length) return admin;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (!projectId || !serviceAccountPath) throw new Error('Set FIREBASE_PROJECT_ID and FIREBASE_SERVICE_ACCOUNT_PATH first.');
  const serviceAccount = require(require('path').resolve(serviceAccountPath));
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount), projectId });
  return admin;
}
module.exports = { getFirebaseAdmin };
