
// Importações necessárias para o Firebase (disponíveis globalmente no Service Worker)
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

// A sua configuração do Firebase
const firebaseConfig = {
  "projectId": "studio-5790951349-d2e87",
  "appId": "1:150108774051:web:eb6ae2c4aba6260f10e916",
  "apiKey": "AIzaSyDf458xi83-IQMskiIJcmsy-HrLYrItRA4",
  "authDomain": "studio-5790951349-d2e87.firebaseapp.com",
  "messagingSenderId": "150108774051",
  "storageBucket": "studio-5790951349-d2e87.firebasestorage.app"
};


// Inicialize o Firebase
const app = firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// Adiciona um listener para quando o Service Worker é instalado
self.addEventListener('install', (event) => {
  console.log('Service Worker instalando.');
  // Força o novo Service Worker a tornar-se ativo
  event.waitUntil(self.skipWaiting());
});

// Adiciona um listener para quando o Service Worker é ativado
self.addEventListener('activate', (event) => {
  console.log('Service Worker ativando.');
  // Assume o controlo imediato de todas as páginas abertas
  event.waitUntil(self.clients.claim());
});

// Handler para mensagens recebidas em segundo plano
messaging.onBackgroundMessage((payload) => {
  console.log("Background message received: ", payload);

  // CORREÇÃO: Evita notificações duplicadas. Se o payload já tiver um campo 'notification',
  // deixa o navegador/sistema lidar com ele. O nosso Service Worker só deve agir
  // em mensagens 'data-only', que é o que a nossa API envia.
  if (payload.notification) {
    return;
  }

  // Extrai os dados do nosso payload 'data'
  const notificationTitle = payload.data.title;
  const notificationOptions = {
    body: payload.data.body,
    icon: payload.data.icon || "/logo.png",
    data: {
      url: payload.data.url, // Passa a URL para ser usada no evento de clique
    },
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});


// Handler para o clique na notificação
self.addEventListener('notificationclick', (event) => {
  console.log('On notification click: ', event.notification);
  // Fecha a notificação
  event.notification.close();

  const urlToOpen = event.notification.data.url || '/';

  // Abre a URL associada à notificação
  event.waitUntil(clients.matchAll({
    type: "window"
  }).then((clientList) => {
    // Se a janela/aba já estiver aberta, foca nela
    for (const client of clientList) {
      if (client.url === urlToOpen && 'focus' in client) {
        return client.focus();
      }
    }
    // Caso contrário, abre uma nova janela/aba
    if (clients.openWindow) {
      return clients.openWindow(urlToOpen);
    }
  }));
});
