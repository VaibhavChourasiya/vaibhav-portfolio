import {
  applicationDefault,
  cert,
  getApp,
  getApps,
  initializeApp,
  type App,
} from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, type Firestore } from 'firebase-admin/firestore';

let adminApp: App | null = null;
let adminDb: Firestore | null = null;
let adminAuth: Auth | null = null;

/**
 * Initializes Firebase Admin as a cached singleton safe for both local Node.js
 * and Vercel serverless warm/cold invocations.
 */
export function ensureFirebaseAdminInitialized(): App | null {
  if (adminApp && adminDb && adminAuth) {
    return adminApp;
  }

  if (getApps().length > 0) {
    adminApp = getApp();
  } else {
    const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
    const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY?.trim();

    if (projectId && clientEmail && privateKeyRaw) {
      const privateKey = privateKeyRaw.replace(/\\n/g, '\n');
      adminApp = initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
        projectId,
      });
    } else if (projectId) {
      adminApp = initializeApp({
        credential: applicationDefault(),
        projectId,
      });
    } else {
      console.warn(
        '[firebaseAdmin] Missing FIREBASE_PROJECT_ID. Server booted in unconfigured mode; Firestore routes will return 503 until configured.'
      );
      return null;
    }
  }

  const databaseId = process.env.FIRESTORE_DATABASE_ID?.trim();
  adminDb =
    databaseId && databaseId !== '(default)'
      ? getFirestore(adminApp, databaseId)
      : getFirestore(adminApp);

  adminAuth = getAuth(adminApp);
  return adminApp;
}

ensureFirebaseAdminInitialized();

export const isFirebaseAdminReady = (): boolean => {
  ensureFirebaseAdminInitialized();
  return Boolean(adminApp && adminDb && adminAuth);
};

export function requireFirestore(): Firestore {
  ensureFirebaseAdminInitialized();
  if (!adminDb) {
    throw new Error('Firebase Admin Firestore is not configured. Check backend/.env variables.');
  }
  return adminDb;
}

export function requireAdminAuth(): Auth {
  ensureFirebaseAdminInitialized();
  if (!adminAuth) {
    throw new Error('Firebase Admin Auth is not configured. Check backend/.env variables.');
  }
  return adminAuth;
}

export { adminApp, adminDb, adminAuth, FieldValue };
