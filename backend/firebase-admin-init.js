// Server-only Firebase Admin SDK bootstrap. Never expose service-account JSON to the browser.
const admin = require('firebase-admin');
function getFirebaseAdmin() {
  if (admin.apps.length) return admin;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!projectId || (!serviceAccountPath && !serviceAccountJson)) {
    throw new Error('Set FIREBASE_PROJECT_ID and either FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_JSON.');
  }
  // Hosting providers such as Render can store the service account as a private
  // environment secret, avoiding a credential file in the deployed repository.
  let serviceAccount;
  if (serviceAccountJson) {
    try { serviceAccount = JSON.parse(serviceAccountJson); }
    catch { throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.'); }
  } else {
    serviceAccount = require(require('path').resolve(serviceAccountPath));
  }
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount), projectId });
  return admin;
}
module.exports = { getFirebaseAdmin };
