/* Scripts compat */
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js");

/* Versione SEMPRE que mudar esse arquivo */
self.__SW_VERSION__ = "2025-10-11-03";
self.addEventListener('install', () => {
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

/* Seu config público */
firebase.initializeApp({
  apiKey: "AIzaSyDf458xi83-IQMskiIJcmsy-HrLYrItRA4",
  authDomain: "studio-5790951349-d2e87.firebaseapp.com",
  projectId: "studio-5790951349-d2e87",
  storageBucket: "studio-5790951349-d2e87.firebasestorage.app",
  messagingSenderId: "150108774051",
  appId: "1:150108774051:web:eb6ae2c4aba6260f10e916",
});

const messaging = firebase.messaging();

/* BG handler: cobre notification e data-only */
messaging.onBackgroundMessage((payload) => {
  console.log("Background message received: ", payload);
  const n = payload.notification || {};
  const title = n.title || (payload.data && payload.data.title) || "Nova Notificação";
  const body  = n.body  || (payload.data && payload.data.body)  || "";
  const icon  = n.icon  || (payload.data && payload.data.icon)  || "/logo.png";
  const url   = (payload.fcmOptions && payload.fcmOptions.link) || (payload.data && payload.data.url) || self.origin;

  self.registration.showNotification(title, { body, icon, data: { url } });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || self.origin;
  event.waitUntil(clients.openWindow(url));
});
