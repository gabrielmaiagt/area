
import * as admin from 'firebase-admin';

const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  : undefined;

let adminApp: admin.app.App;

// Garante que a inicialização só acontece uma vez.
if (admin.apps.length === 0) {
    if (serviceAccount) {
        adminApp = admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
    } else {
        console.warn("FIREBASE_SERVICE_ACCOUNT not set. Firebase Admin SDK features will be unavailable.");
        // Em ambientes de desenvolvimento sem a chave, podemos inicializar sem credenciais
        // para evitar que a aplicação quebre, embora as funcionalidades de admin não funcionem.
        adminApp = admin.initializeApp();
    }
} else {
    adminApp = admin.app();
}


export const getAdminApp = () => {
    // A verificação agora é feita no uso, não na inicialização.
    if (!serviceAccount && process.env.NODE_ENV === "production") {
        throw new Error("Firebase Admin SDK not initialized. Service account is missing in production.");
    }
    return adminApp;
};
