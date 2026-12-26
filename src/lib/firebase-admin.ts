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
  if (getApps().length > 0) {
    return getApp();
  }

  let serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

  if (!serviceAccountJson) {
    const serviceAccountPath = path.join(
      process.cwd(),
      "meterline-service-account.json.json"
    );

    try {
      serviceAccountJson = readFileSync(
        serviceAccountPath,
        "utf8"
      );
    } catch {
      throw new Error(
        "Firebase Admin credentials are not configured. Set FIREBASE_SERVICE_ACCOUNT_JSON."
      );
    }
  }

  let serviceAccount: {
    project_id: string;
    client_email: string;
    private_key: string;
  };

  try {
    serviceAccount = JSON.parse(serviceAccountJson);
  } catch {
    throw new Error(
      "FIREBASE_SERVICE_ACCOUNT_JSON must contain valid service account JSON."
    );
  }

  return initializeApp({
  credential: cert({
    projectId: serviceAccount.project_id,
    clientEmail: serviceAccount.client_email,
    privateKey: serviceAccount.private_key,
  }),
});
}

const firebaseAdminApp = createFirebaseAdminApp();

export const adminDb = getFirestore(firebaseAdminApp);