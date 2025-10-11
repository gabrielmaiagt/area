// Scripts for firebase and firebase messaging
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js");

// Get Firebase config from URL query params
const urlParams = new URLSearchParams(self.location.search);
const firebaseConfig = Object.fromEntries(urlParams.entries());

// Initialize Firebase
if (firebaseConfig.apiKey) {
  firebase.initializeApp(firebaseConfig);

  const messaging = firebase.messaging();

  // Handler for background messages
  messaging.onBackgroundMessage((payload) => {
    console.log(
      "[firebase-messaging-sw.js] Received background message ",
      payload
    );
    
    const notificationTitle = payload.notification?.title || (payload.data && payload.data.title) || "Nova Notificação";
    const notificationOptions = {
      body: payload.notification?.body || (payload.data && payload.data.body) || "",
      icon: payload.notification?.icon || (payload.data && payload.data.icon) || "/logo.png",
      data: {
        url: payload.fcmOptions?.link || (payload.data && payload.data.url) || self.origin,
      },
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });
} else {
    console.error("Firebase config not found in Service Worker. Push notifications will not work in the background.");
}


// Handler for when a notification is clicked
self.addEventListener("notificationclick", (event) => {
  console.log("[firebase-messaging-sw.js] Notification click Received.", event.notification);

  event.notification.close();
  
  const urlToOpen = event.notification.data?.url || self.origin;
  
  event.waitUntil(
    clients.matchAll({
      type: "window",
      includeUncontrolled: true,
    }).then((clientList) => {
      // If a window for the app is already open, focus it
      for (const client of clientList) {
        if (client.url === urlToOpen && "focus" in client) {
          return client.focus();
        }
      }
      // Otherwise, open a new window
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
