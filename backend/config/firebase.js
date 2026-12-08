const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

const serviceAccountPath = path.join(__dirname, "..", "serviceAccountKey.json");

let db = null;

/**
 * Initialize Firebase Admin SDK when a valid serviceAccountKey.json is present.
 * Leaves `db` as null if the file is missing or still contains placeholder values.
 */
function initFirebase() {
  if (!fs.existsSync(serviceAccountPath)) {
    console.warn("[Firebase] serviceAccountKey.json tidak ditemukan. Berjalan tanpa Firebase.");
    return;
  }

  try {
    const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, "utf8"));

    if (
      !serviceAccount.project_id ||
      serviceAccount.project_id.startsWith("REPLACE_WITH_")
    ) {
      console.warn(
        "[Firebase] serviceAccountKey.json masih berisi placeholder. Isi kredensial asli untuk mengaktifkan Firebase."
      );
      return;
    }

    const config = {
      credential: admin.credential.cert(serviceAccount),
    };

    if (
      process.env.FIREBASE_DATABASE_URL &&
      !process.env.FIREBASE_DATABASE_URL.includes("your-project-id")
    ) {
      config.databaseURL = process.env.FIREBASE_DATABASE_URL;
    }

    if (!admin.apps.length) {
      admin.initializeApp(config);
    }

    db = admin.firestore();
    console.log("[Firebase] Terhubung ke Firebase Firestore.");
  } catch (error) {
    console.error("[Firebase] Gagal inisialisasi:", error.message);
  }
}

initFirebase();

module.exports = { admin, db };
