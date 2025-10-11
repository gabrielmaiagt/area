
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

let adminApp: admin.app.App;

function initializeAdminApp() {
    if (admin.apps.length > 0) {
        adminApp = admin.app();
        return;
    }

    const serviceAccount = parseServiceAccount();

    if (serviceAccount) {
        adminApp = admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
    } else {
        // Se não houver conta de serviço, a inicialização falhará em produção.
        // Em desenvolvimento, permite continuar, mas com funcionalidades limitadas.
        if (process.env.NODE_ENV !== 'production') {
            adminApp = admin.initializeApp();
            console.warn("SDK de Admin do Firebase inicializado sem credenciais. As funcionalidades do Admin falharão.");
        } else {
            // Em produção, é crucial que a conta de serviço esteja presente.
            // Lançar um erro aqui torna o problema imediatamente visível.
            throw new Error("FIREBASE_SERVICE_ACCOUNT não definida ou inválida na produção. A inicialização do Admin SDK falhou.");
        }
    }
}

// Inicializa a aplicação na primeira vez que o módulo é carregado.
initializeAdminApp();

// Função exportada para obter a instância da app já inicializada.
export const getAdminApp = (): admin.app.App => {
    if (!adminApp) {
        // Este bloco serve como uma salvaguarda, mas a chamada acima já deve ter tratado disto.
        initializeAdminApp();
    }
    return adminApp;
};
