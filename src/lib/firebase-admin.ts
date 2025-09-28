
import * as admin from 'firebase-admin';

// Check if the required environment variables are set.
const hasFirebaseAdminConfig = 
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY;

if (!admin.apps.length && hasFirebaseAdminConfig) {
  const serviceAccount: admin.ServiceAccount = {
    projectId: process.env.FIREBASE_PROJECT_ID as string,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL as string,
    privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  };

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

// Throw an error if the config is not available, except in production environments
// where we might have a different way of providing credentials.
if (!hasFirebaseAdminConfig && process.env.NODE_ENV !== 'production') {
    console.warn("Configuração do Firebase Admin não encontrada. Verifique suas variáveis de ambiente. O SDK do Admin não será inicializado.");
}

const firestoreAdmin = hasFirebaseAdminConfig ? admin.firestore() : null;
const authAdmin = hasFirebaseAdminConfig ? admin.auth() : null;

export { firestoreAdmin, authAdmin };
