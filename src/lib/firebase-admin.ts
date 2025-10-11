
import * as admin from 'firebase-admin';

const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  : undefined;

let adminApp: admin.app.App;

if (serviceAccount) {
    if (!admin.apps.length) {
        adminApp = admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
    } else {
        adminApp = admin.app();
    }
} else {
    console.warn("FIREBASE_SERVICE_ACCOUNT not set. Firebase Admin SDK not initialized.");
    // Criar uma app "falsa" para evitar que o código quebre, mas que não funcionará
    if (!admin.apps.length) {
        adminApp = admin.initializeApp();
    } else {
        adminApp = admin.app();
    }
}


export const getAdminApp = () => {
    if (!serviceAccount) {
        throw new Error("Firebase Admin SDK not initialized. Service account is missing.");
    }
    return adminApp;
};
