/* public/firebase-messaging-sw.js  — versão compat e anti-duplicação */
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js");

/* BUMP de versão SEMPRE que editar o SW */
self.__SW_VERSION__ = "2025-10-11-06";
self.addEventListener('install', () => {
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});


/* -> Coloque seu config público aqui (mesmo do front) */
firebase.initializeApp({
  apiKey: "AIzaSyDf458xi83-IQMskiIJcmsy-HrLYrItRA4",
  authDomain: "studio-5790951349-d2e87.firebaseapp.com",
  projectId: "studio-5790951349-d2e87",
  storageBucket: "studio-5790951349-d2e87.firebasestorage.app",
  messagingSenderId: "150108774051",
  appId: "1:150108774051:web:eb6ae2c4aba6260f10e916",
});

const messaging = firebase.messaging();

/**
 * Regras:
 * - O servidor agora envia "data-only" payloads.
 * - O Service Worker SEMPRE é responsável por mostrar a notificação.
 * - URL de clique: tenta webpush.fcmOptions.link, depois data.url, senão origem.
 */
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);

  // Extrai os dados da notificação do payload `data`.
  const notificationTitle = payload.data.title || "Nova notificação";
  const notificationOptions = {
    body: payload.data.body || "",
    icon: payload.data.icon || "/logo.png",
    data: { 
      url: payload.data.url || self.origin 
    },
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || self.origin;

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      // Se uma janela com a mesma URL já estiver aberta, foca nela.
      for (const client of clientList) {
        if (client.url === url && 'focus' in client) {
          return client.focus();
        }
      }
      // Se não, abre uma nova janela.
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    })
  );
});
