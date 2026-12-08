/**
 * FreshPalengke / Mamburao Talipapa — Firestore backup
 *
 * Exports every top-level collection and recursively exports every
 * document's subcollections. This script only READS Firestore data.
 *
 * Run from the FreshPalengke project folder:
 *   node export-firestore.cjs
 *
 * Service account JSON stays on your computer and must never be uploaded
 * to GitHub or shared publicly.
 */

const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

const SERVICE_ACCOUNT_PATH =
  "E:/FreshPalengke-Secrets/firebase-service-account.json";

const OUTPUT_FOLDER = path.join(__dirname, "firestore-backups");

function serialize(value) {
  if (value === null || value === undefined) return value;

  if (value instanceof admin.firestore.Timestamp) {
    return {
      __firestoreType: "Timestamp",
      value: value.toDate().toISOString()
    };
  }

  if (value instanceof admin.firestore.GeoPoint) {
    return {
      __firestoreType: "GeoPoint",
      latitude: value.latitude,
      longitude: value.longitude
    };
  }

  if (value instanceof admin.firestore.DocumentReference) {
    return {
      __firestoreType: "DocumentReference",
      path: value.path
    };
  }

  if (Buffer.isBuffer(value)) {
    return {
      __firestoreType: "Bytes",
      base64: value.toString("base64")
    };
  }

  if (Array.isArray(value)) {
    return value.map(serialize);
  }

  if (typeof value === "object") {
    // Firestore Blob values expose toBase64() in supported SDK versions.
    if (typeof value.toBase64 === "function") {
      return {
        __firestoreType: "Bytes",
        base64: value.toBase64()
      };
    }

    const result = {};
    for (const [key, nestedValue] of Object.entries(value)) {
      result[key] = serialize(nestedValue);
    }
    return result;
  }

  return value;
}

async function exportCollection(collectionRef, stats) {
  const snapshot = await collectionRef.get();
  const exportedDocuments = [];

  for (const docSnapshot of snapshot.docs) {
    stats.documents += 1;
    console.log(`Exporting ${docSnapshot.ref.path}`);

    const nestedCollections = {};
    const subcollections = await docSnapshot.ref.listCollections();

    for (const subcollectionRef of subcollections) {
      nestedCollections[subcollectionRef.id] =
        await exportCollection(subcollectionRef, stats);
    }

    exportedDocuments.push({
      id: docSnapshot.id,
      path: docSnapshot.ref.path,
      data: serialize(docSnapshot.data()),
      subcollections: nestedCollections
    });
  }

  return exportedDocuments;
}

async function main() {
  if (!fs.existsSync(SERVICE_ACCOUNT_PATH)) {
    throw new Error(
      "Service account file not found at:\n" +
      SERVICE_ACCOUNT_PATH +
      "\nCheck that the JSON file exists at that exact location."
    );
  }

  const serviceAccount = JSON.parse(
    fs.readFileSync(SERVICE_ACCOUNT_PATH, "utf8")
  );

  if (!serviceAccount.project_id) {
    throw new Error("The service account JSON is missing project_id.");
  }

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: serviceAccount.project_id
  });

  const db = admin.firestore();
  const stats = { documents: 0 };

  console.log("Starting READ-ONLY Firestore backup...");
  console.log("Firebase project:", serviceAccount.project_id);
  console.log("Database: (default)");
  console.log("This script will not edit or delete Firebase data.\n");

  const collectionRefs = await db.listCollections();
  const backup = {
    backupFormat: "freshpalengke-firestore-json-v1",
    projectId: serviceAccount.project_id,
    database: "(default)",
    exportedAt: new Date().toISOString(),
    collectionCount: collectionRefs.length,
    documentCount: 0,
    collections: {}
  };

  for (const collectionRef of collectionRefs) {
    console.log(`\nCollection: ${collectionRef.id}`);
    backup.collections[collectionRef.id] =
      await exportCollection(collectionRef, stats);
  }

  backup.documentCount = stats.documents;

  fs.mkdirSync(OUTPUT_FOLDER, { recursive: true });

  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-");

  const outputPath = path.join(
    OUTPUT_FOLDER,
    `freshpalengke-firestore-backup-${timestamp}.json`
  );

  fs.writeFileSync(
    outputPath,
    JSON.stringify(backup, null, 2),
    "utf8"
  );

  console.log("\n========================================");
  console.log("BACKUP COMPLETED");
  console.log("Collections:", backup.collectionCount);
  console.log("Documents:", backup.documentCount);
  console.log("Saved file:", outputPath);
  console.log("========================================");
  console.log(
    "\nKeep this backup safe. Do not upload your service account JSON."
  );

  await admin.app().delete();
}

main().catch(async (error) => {
  console.error("\nBACKUP FAILED:");
  console.error(error && error.message ? error.message : error);

  try {
    if (admin.apps.length) {
      await admin.app().delete();
    }
  } catch (_) {
    // Ignore cleanup errors.
  }

  process.exitCode = 1;
});
