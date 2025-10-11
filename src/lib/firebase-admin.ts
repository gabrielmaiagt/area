
import * as admin from 'firebase-admin';

// Carrega as variáveis de ambiente do ficheiro .env. Isto é crucial para ambientes de desenvolvimento.
require('dotenv').config();

let adminApp: admin.app.App | undefined;

function initializeAdminApp(): admin.app.App {
    const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;

    if (!serviceAccountString) {
        throw new Error("A variável de ambiente FIREBASE_SERVICE_ACCOUNT não foi encontrada.");
    }

    try {
        const serviceAccountJson = JSON.parse(serviceAccountString);

        // Correção definitiva: A `private_key` vem com `\\n` em vez de `\n` da variável de ambiente.
        // Precisamos de substituir manualmente para que o SDK do Firebase a aceite.
        serviceAccountJson.private_key = serviceAccountJson.private_key.replace(/\\n/g, '\n');

        if (admin.apps.length > 0) {
            // Se já houver uma app inicializada, retorna-a.
            // Isto pode acontecer em ambientes com "hot-reloading".
            return admin.apps[0]!;
        }

        // Inicializa a app do Firebase Admin com as credenciais corrigidas.
        return admin.initializeApp({
            credential: admin.credential.cert(serviceAccountJson)
        });

    } catch (e: any) {
        console.error("Falha CRÍTICA ao inicializar o Firebase Admin SDK:", e.message);
        // Lança um erro claro que será capturado pela API route.
        throw new Error("A variável FIREBASE_SERVICE_ACCOUNT contém um JSON inválido ou está mal formatada.");
    }
}

/**
 * Obtém a instância da aplicação de Admin do Firebase.
 * Implementa um padrão Singleton para garantir que a app só é inicializada uma vez.
 */
export const getAdminApp = (): admin.app.App => {
    if (!adminApp) {
        adminApp = initializeAdminApp();
    }
    return adminApp;
};
