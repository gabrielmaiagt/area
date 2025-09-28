
import * as admin from 'firebase-admin';

// Check if the required environment variables are set.
const hasFirebaseAdminConfig = 
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY;

let firestoreAdmin: admin.firestore.Firestore;
let authAdmin: admin.auth.Auth;

if (hasFirebaseAdminConfig) {
  if (!admin.apps.length) {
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
  firestoreAdmin = admin.firestore();
  authAdmin = admin.auth();
} else {
    // Provide a dummy implementation or throw an error if the config is not available.
    // This is to prevent runtime errors when the environment variables are not set.
    const errorMessage = "Configuração do Firebase Admin não encontrada. Verifique suas variáveis de ambiente.";
    
    // We create mock objects that will throw an error when used.
    // This makes it clear that the admin SDK is not configured.
    const createProxy = () => new Proxy({}, {
        get: () => { throw new Error(errorMessage); }
    });

    firestoreAdmin = createProxy() as admin.firestore.Firestore;
    authAdmin = createProxy() as admin.auth.Auth;
    
    if (process.env.NODE_ENV === 'development') {
      console.warn(errorMessage);
    }
}


export { firestoreAdmin, authAdmin };
