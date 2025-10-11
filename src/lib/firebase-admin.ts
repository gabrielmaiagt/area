
import * as admin from 'firebase-admin';

// Carrega as variáveis de ambiente do ficheiro .env
require('dotenv').config();

let adminApp: admin.app.App | undefined;

function initializeAdminApp(): admin.app.App {
    const serviceAccountEnv = process.env.FIREBASE_SERVICE_ACCOUNT;

    if (!serviceAccountEnv) {
        throw new Error("FIREBASE_SERVICE_ACCOUNT não definida ou inválida na produção. A inicialização do Admin SDK falhou.");
    }

    try {
        const serviceAccount = JSON.parse(serviceAccountEnv);

        if (admin.apps.length > 0) {
            return admin.app();
        }

        return admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
    } catch (e) {
        console.error("Falha ao analisar FIREBASE_SERVICE_ACCOUNT. Certifique-se de que é um JSON válido.", e);
        throw new Error("A variável FIREBASE_SERVICE_ACCOUNT contém um JSON inválido.");
    }
}

export const getAdminApp = (): admin.app.App => {
    if (!adminApp) {
        adminApp = initializeAdminApp();
    }
    return adminApp;
};
