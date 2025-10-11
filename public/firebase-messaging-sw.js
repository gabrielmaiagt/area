/* global importScripts, firebase, self, clients */

// Importa as versões de compatibilidade dos scripts do Firebase,
// que são necessárias para o ambiente do Service Worker.
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js");

// **NÃO USE VARIÁVEIS DE AMBIENTE AQUI**
// O Service Worker é executado num contexto separado e não tem acesso a process.env.
// Os valores precisam de estar "hard-coded".
const firebaseConfig = {
  apiKey: "AIzaSyDf458xi83-IQMskiIJcmsy-HrLYrItRA4",
  authDomain: "studio-5790951349-d2e87.firebaseapp.com",
  projectId: "studio-5790951349-d2e87",
  storageBucket: "studio-5790951349-d2e87.firebasestorage.app",
  messagingSenderId: "150108774051",
  appId: "1:150108774051:web:eb6ae2c4aba6260f10e916",
};

firebase.initializeApp(firebaseConfig);

// Obtém a instância do Messaging usando a API de compatibilidade.
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log(
    "[firebase-messaging-sw.js] Received background message ",
    payload
  );
  
  // Extrai os dados da notificação do payload.
  // Prioriza o objeto `notification`, mas tem fallback para o objeto `data`
  // para maior flexibilidade no envio.
  const notificationTitle = payload.notification?.title || payload.data?.title || "Nova Notificação";
  const notificationOptions = {
    body: payload.notification?.body || payload.data?.body || "",
    icon: payload.notification?.icon || payload.data?.icon || "/logo.png",
    // Armazena a URL para ser usada no evento de clique.
    data: { 
      url: payload.fcmOptions?.link || payload.data?.link || self.origin 
    },
  };

  // Exibe a notificação para o usuário.
  self.registration.showNotification(notificationTitle, notificationOptions);
});

// Listener para o evento de clique na notificação.
self.addEventListener("notificationclick", (event) => {
  // Fecha a notificação que foi clicada.
  event.notification.close();

  // Obtém a URL a partir dos dados da notificação.
  const urlToOpen = event.notification.data?.url || self.origin;

  // Foca numa janela já aberta do site ou abre uma nova.
  event.waitUntil(
    clients.matchAll({
      type: "window",
      includeUncontrolled: true,
    }).then((clientList) => {
      // Se uma janela para a URL já estiver aberta, foque nela.
      for (const client of clientList) {
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }
      // Se não, abra uma nova janela.
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
