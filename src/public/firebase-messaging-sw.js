/* public/firebase-messaging-sw.js  — versão compat e anti-duplicação */
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js");

/* BUMP de versão SEMPRE que editar o SW */
self.__SW_VERSION__ = "2025-10-11-05";
self.skipWaiting();
self.clientsClaim();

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
 * - Se o payload já tiver `notification`, o Chrome mostra sozinho (não chamamos showNotification) -> evita duplicar.
 * - Se vier "data-only", mostramos nós via showNotification.
 * - URL de clique: tenta webpush.fcmOptions.link, depois data.url, senão origem.
 */
messaging.onBackgroundMessage((payload) => {
  // Se já tem `notification`, deixe o navegador exibir (para não duplicar)
  if (payload.notification) return;

  const title = (payload.data && payload.data.title) || "Nova notificação";
  const body  = (payload.data && payload.data.body)  || "";
  const icon  = (payload.data && payload.data.icon)  || "/logo.png";

  const url =
    (payload.fcmOptions && payload.fcmOptions.link) ||
    (payload.data && payload.data.url) ||
    self.origin;

  self.registration.showNotification(title, {
    body,
    icon,
    data: { url },
    // opcional: use uma tag fixa para substituir a notificação anterior
    // tag: "global",
    // renotify: false,
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || self.origin;

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        // se já há uma aba do mesmo origin, apenas foca/navega
        if ("navigate" in client) {
          // se a aba já está na mesma URL, só foca; senão navega
          if (client.url === url && "focus" in client) return client.focus();
          return client.navigate(url);
        }
      }
      // senão, abre nova
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});
