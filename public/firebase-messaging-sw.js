/* public/firebase-messaging-sw.js */
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js");

self.__SW_VERSION__ = "2025-10-11-08"; // Versão incrementada

// Garante que o novo SW assuma o controlo imediatamente
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim()); // CORREÇÃO: self.clients.claim() é uma função
});


firebase.initializeApp({
  apiKey: "AIzaSyDf458xi83-IQMskiIJcmsy-HrLYrItRA4",
  authDomain: "studio-5790951349-d2e87.firebaseapp.com",
  projectId: "studio-5790951349-d2e87",
  storageBucket: "studio-5790951349-d2e87.firebasestorage.app",
  messagingSenderId: "150108774051",
  appId: "1:150108774051:web:eb6ae2c4aba6260f10e916",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log("Background message received: ", payload);

  const notificationTitle = payload.notification?.title || (payload.data && payload.data.title) || "Nova Notificação";
  const notificationOptions = {
    body: payload.notification?.body || (payload.data && payload.data.body) || "",
    icon: payload.notification?.icon || (payload.data && payload.data.icon) || "https://i.postimg.cc/qRMw2F8T/logo-escura.png",
    data: {
      url: (payload.fcmOptions && payload.fcmOptions.link) || (payload.data && payload.data.url) || self.origin,
    },
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});


self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const urlToOpen = event.notification.data.url;

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      // Se uma janela com a mesma URL já estiver aberta, foque nela.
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
