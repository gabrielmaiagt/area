
import * as admin from 'firebase-admin';

// Função para analisar a chave da conta de serviço de forma segura
function parseServiceAccount(): admin.ServiceAccount | undefined {
  const serviceAccountEnv = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!serviceAccountEnv) {
    console.warn("FIREBASE_SERVICE_ACCOUNT não está definida.");
    return undefined;
  }
  try {
    // A variável de ambiente será sempre uma string. Nós precisamos de a analisar como JSON.
    return JSON.parse(serviceAccountEnv);
  } catch (e) {
    console.error("Falha ao analisar FIREBASE_SERVICE_ACCOUNT. Certifique-se de que é um JSON válido e não está dentro de plicas desnecessárias.", e);
    return undefined;
  }
}

// Armazena a instância da aplicação numa variável global para reutilização
let adminApp: admin.app.App | undefined;

// Função exportada para obter a instância da app, inicializando-a apenas se necessário
export const getAdminApp = (): admin.app.App => {
    // Se a app já foi inicializada, retorna-a imediatamente
    if (adminApp) {
        return adminApp;
    }

    // Se já existem apps inicializadas (pode acontecer em alguns ambientes), usa a primeira
    if (admin.apps.length > 0) {
        adminApp = admin.app();
        return adminApp;
    }

    // Se não, tenta inicializar uma nova app
    const serviceAccount = parseServiceAccount();

    if (serviceAccount) {
        adminApp = admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
        return adminApp;
    }

    // Em ambientes de desenvolvimento sem credenciais, inicializa sem elas, mas com aviso.
    if (process.env.NODE_ENV !== 'production') {
        adminApp = admin.initializeApp();
        console.warn("SDK de Admin do Firebase inicializado sem credenciais. As funcionalidades do Admin falharão.");
        return adminApp;
    }
    
    // Em produção, se chegarmos aqui, é um erro fatal.
    throw new Error("FIREBASE_SERVICE_ACCOUNT não definida ou inválida na produção. A inicialização do Admin SDK falhou.");
};
