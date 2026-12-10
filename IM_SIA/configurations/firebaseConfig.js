// Firebase Admin SDK configuration (BACKEND ONLY).
// The service account key must never be copied into the React website.

const fs = require("fs");
const path = require("path");
const {
  initializeApp,
  cert,
  applicationDefault,
  getApps
} = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");

const KEY_FILE_PATH = path.join(
  __dirname,
  "..",
  "credentials",
  "serviceAccountKey.json"
);

/**
 * Picks the credentials to use, in this order:
 * 1. FIREBASE_SERVICE_ACCOUNT environment variable (used on Render / hosting)
 * 2. credentials/serviceAccountKey.json file (used on your own computer)
 * 3. Google default credentials (used if deployed to Google Cloud)
 */
function loadCredential() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    try {
      return cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT));
    } catch (error) {
      throw new Error(
        "FIREBASE_SERVICE_ACCOUNT is not valid JSON. Paste the whole contents of serviceAccountKey.json."
      );
    }
  }

  if (fs.existsSync(KEY_FILE_PATH)) {
    return cert(require(KEY_FILE_PATH));
  }

  console.warn(
    "No service account found. Put serviceAccountKey.json in the credentials folder or set FIREBASE_SERVICE_ACCOUNT."
  );
  return applicationDefault();
}

// Initialize only once, even if this file is required by many modules.
const app = getApps().length > 0
  ? getApps()[0]
  : initializeApp({ credential: loadCredential() });

// Firestore database and Firebase Auth (used to verify user ID tokens)
const db = getFirestore(app);
const auth = getAuth(app);

module.exports = { db, auth };
