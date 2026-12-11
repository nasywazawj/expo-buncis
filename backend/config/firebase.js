const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

const DEFAULT_DATABASE_URL =
  "https://data-sensor-e17ed-default-rtdb.asia-southeast1.firebasedatabase.app";
const serviceAccountPath = path.join(__dirname, "..", "serviceAccountKey.json");

let db = null;

/**
 * Initialize Firebase Admin SDK for Realtime Database when a valid
 * serviceAccountKey.json is present.
 */
function initFirebase() {
  if (!fs.existsSync(serviceAccountPath)) {
    console.warn("[Firebase] serviceAccountKey.json tidak ditemukan.");
    return;
  }

  try {
    const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, "utf8"));

    if (
      !serviceAccount.project_id ||
      serviceAccount.project_id.startsWith("REPLACE_WITH_")
    ) {
      console.warn(
        "[Firebase] serviceAccountKey.json masih berisi placeholder. Isi kredensial asli untuk mengaktifkan Firebase Admin."
      );
      return;
    }

    const databaseURL = process.env.FIREBASE_DATABASE_URL || DEFAULT_DATABASE_URL;

    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        databaseURL,
      });
    }

    db = admin.database();
    console.log(`[Firebase] Terhubung ke Realtime Database: ${databaseURL}`);
  } catch (error) {
    console.error("[Firebase] Gagal inisialisasi:", error.message);
  }
}

initFirebase();

module.exports = { admin, db, DEFAULT_DATABASE_URL };
