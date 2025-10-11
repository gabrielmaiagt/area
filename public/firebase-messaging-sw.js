// Importa os scripts necessários do Firebase.
// Estes scripts são para a versão compat (v9), que é mais simples de usar em Service Workers.
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js");

//
// **CONFIGURAÇÃO CRÍTICA DO FIREBASE**
//
// Este objeto de configuração DEVE corresponder exatamente ao que você tem
// no lado do cliente (em src/lib/firebase.ts). Como o Service Worker
// é executado num ambiente separado, ele não tem acesso às variáveis
// de ambiente do seu projeto Next.js (process.env).
//
const firebaseConfig = {
  apiKey: "AIzaSyDf458xi83-IQMskiIJcmsy-HrLYrItRA4",
  authDomain: "studio-5790951349-d2e87.firebaseapp.com",
  projectId: "studio-5790951349-d2e87",
  storageBucket: "studio-5790951349-d2e87.firebasestorage.app",
  messagingSenderId: "150108774051",
  appId: "1:150108774051:web:eb6ae2c4aba6260f10e916",
};

// Inicializa o Firebase app com a configuração acima.
firebase.initializeApp(firebaseConfig);

// Obtém a instância do serviço de mensagens.
const messaging = firebase.messaging();

/**
 * onBackgroundMessage é chamado quando o site está em segundo plano ou fechado
 * e uma notificação push é recebida.
 * É da responsabilidade deste código exibir a notificação para o utilizador.
 */
messaging.onBackgroundMessage((payload) => {
  console.log(
    "[firebase-messaging-sw.js] Received background message ",
    payload
  );

  // Extrai o título e o corpo da notificação do payload.
  // Procura primeiro no campo `notification`, depois no campo `data` como fallback.
  const notificationTitle = payload.notification?.title || payload.data?.title || "Nova Notificação";
  const notificationOptions = {
    body: payload.notification?.body || payload.data?.body || "",
    icon: payload.notification?.icon || "/logo.png", // Ícone padrão
    data: {
        // A URL que será aberta quando o utilizador clicar na notificação.
        url: payload.fcmOptions?.link || payload.data?.link || self.origin
    }
  };

  // Exibe a notificação usando a API de Notificações do navegador.
  self.registration.showNotification(notificationTitle, notificationOptions);
});

/**
 * O evento 'notificationclick' é disparado quando o utilizador clica
 * numa notificação que foi exibida pelo Service Worker.
 */
self.addEventListener('notificationclick', (event) => {
  // Fecha a notificação.
  event.notification.close();

  // Obtém a URL a partir dos dados da notificação.
  const urlToOpen = event.notification.data?.url || self.origin;
  
  // Instrui o navegador a abrir uma nova janela/separador com a URL especificada.
  // `event.waitUntil` garante que o Service Worker não seja encerrado antes
  // que a nova janela seja aberta.
  event.waitUntil(
    clients.openWindow(urlToOpen)
  );
});
