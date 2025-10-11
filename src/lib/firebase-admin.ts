
import * as admin from 'firebase-admin';

// Carrega as variáveis de ambiente do ficheiro .env.
require('dotenv').config();

let adminApp: admin.app.App | undefined;

/**
 * Analisa a string da conta de serviço, corrigindo a formatação da chave privada.
 * Esta é a solução robusta para lidar com a forma como as variáveis de ambiente
 * de múltiplas linhas são tratadas em diferentes ambientes (build vs. execução).
 * @param serviceAccountString A string JSON da variável de ambiente.
 * @returns Um objeto de conta de serviço válido.
 */
function parseServiceAccount(serviceAccountString: string): admin.ServiceAccount {
    try {
        const serviceAccountJson = JSON.parse(serviceAccountString);

        // CORREÇÃO CRÍTICA: Assegura que a private_key tem as quebras de linha corretas.
        // As variáveis de ambiente podem escapar o '\n' como '\\n'.
        if (serviceAccountJson.private_key) {
            serviceAccountJson.private_key = serviceAccountJson.private_key.replace(/\\n/g, '\n');
        }

        return serviceAccountJson;
    } catch (e) {
        console.error("Falha CRÍTICA ao analisar FIREBASE_SERVICE_ACCOUNT. Verifique se é um JSON válido.", e);
        throw new Error("A variável de ambiente FIREBASE_SERVICE_ACCOUNT está mal formatada.");
    }
}


function initializeAdminApp(): admin.app.App {
    const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;

    if (!serviceAccountString) {
        console.error("FIREBASE_SERVICE_ACCOUNT não encontrada no ambiente.");
        throw new Error("A variável de ambiente FIREBASE_SERVICE_ACCOUNT não foi encontrada.");
    }
    
    // Evita inicialização dupla em ambientes com hot-reload
    if (admin.apps.length > 0) {
        return admin.apps[0]!;
    }

    const serviceAccount = parseServiceAccount(serviceAccountString);

    return admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

/**
 * Obtém a instância da aplicação de Admin do Firebase (Singleton).
 * A inicialização é "preguiçosa" (lazy), ocorrendo apenas na primeira chamada.
 */
export const getAdminApp = (): admin.app.App => {
    if (!adminApp) {
        adminApp = initializeAdminApp();
    }
    return adminApp;
};
