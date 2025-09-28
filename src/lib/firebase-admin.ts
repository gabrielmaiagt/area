import * as admin from 'firebase-admin';

// Check if the required environment variables are set.
const hasFirebaseAdminConfig = 
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY;

if (hasFirebaseAdminConfig && !admin.apps.length) {
  const serviceAccount: admin.ServiceAccount = {
    projectId: process.env.FIREBASE_PROJECT_ID as string,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL as string,
    // Use `replace` to handle newline characters in private key
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  };

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

// Lazy load the admin services so they are only initialized when accessed.
// This prevents errors during build if the env vars are not set.
const firestoreAdmin = () => admin.firestore();
const authAdmin = () => admin.auth();

export { firestoreAdmin, authAdmin };
