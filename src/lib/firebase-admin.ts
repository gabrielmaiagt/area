
import * as admin from 'firebase-admin';

// Função para analisar a chave da conta de serviço de forma segura
function parseServiceAccount(): admin.ServiceAccount | undefined {
  const serviceAccountEnv = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!serviceAccountEnv) {
    return undefined;
  }
  try {
    // Tenta analisar diretamente, assumindo que já é um objeto JSON válido (comum em alguns ambientes de implantação)
    if (typeof serviceAccountEnv === 'object') {
        return serviceAccountEnv as admin.ServiceAccount;
    }
    // Se for uma string, tenta analisá-la.
    return JSON.parse(serviceAccountEnv);
  } catch (e) {
    console.error("Falha ao analisar FIREBASE_SERVICE_ACCOUNT. Certifique-se de que é um JSON válido.", e);
    return undefined;
  }
}

const serviceAccount = parseServiceAccount();

// Garante que a inicialização só acontece uma vez.
if (admin.apps.length === 0) {
    if (serviceAccount) {
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });
    } else {
        // Em ambientes de desenvolvimento/build sem a chave, podemos inicializar sem credenciais
        // para evitar que a aplicação quebre. As funcionalidades de admin não funcionarão.
        if (process.env.NODE_ENV !== 'production') {
            admin.initializeApp();
        }
        console.warn("FIREBASE_SERVICE_ACCOUNT não definida ou inválida. As funcionalidades do Firebase Admin SDK estarão indisponíveis.");
    }
}

export const getAdminApp = () => {
    // A verificação agora é feita no uso. Se não houver app inicializado E estiver em produção, lança erro.
    if (admin.apps.length === 0) {
        if (process.env.NODE_ENV === 'production') {
            throw new Error("SDK de Admin do Firebase não inicializado. A conta de serviço está em falta ou é inválida na produção.");
        } else {
            // Em desenvolvimento, retorna uma app "falsa" para evitar quebrar, mas avisa.
            console.warn("SDK de Admin do Firebase não está configurado. As chamadas de API do servidor falharão.");
            return admin.initializeApp(); // Tenta inicializar de forma básica se ainda não o fez.
        }
    }
    return admin.app();
};
