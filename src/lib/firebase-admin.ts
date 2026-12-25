import "server-only";

import {
  cert,
  getApp,
  getApps,
  initializeApp,
} from "firebase-admin/app";

import { getFirestore } from "firebase-admin/firestore";
import { readFileSync } from "node:fs";
import path from "node:path";

function createFirebaseAdminApp() {
  const serviceAccountPath = path.join(
    process.cwd(),
    "meterline-service-account.json.json"
  );

  const serviceAccount = JSON.parse(
    readFileSync(serviceAccountPath, "utf8")
  );

  return getApps().length
    ? getApp()
    : initializeApp({
        credential: cert(serviceAccount),
      });
}

const firebaseAdminApp = createFirebaseAdminApp();

export const adminDb = getFirestore(firebaseAdminApp);