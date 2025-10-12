
// Give the service worker access to Firebase Messaging.
// Note that you can only use Firebase Messaging here, other Firebase libraries
// are not available in the service worker.
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

// Initialize the Firebase app in the service worker by passing in
// your app's Firebase config object.
// https://firebase.google.com/docs/web/setup#config-object
const firebaseConfig = {
  "projectId": "studio-5790951349-d2e87",
  "appId": "1:150108774051:web:eb6ae2c4aba6260f10e916",
  "apiKey": "AIzaSyDf458xi83-IQMskiIJcmsy-HrLYrItRA4",
  "authDomain": "studio-5790951349-d2e87.firebaseapp.com",
  "messagingSenderId": "150108774051",
  "storageBucket": "studio-5790951349-d2e87.firebasestorage.app"
};

const app = firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging(app);

// If you would like to customize notifications that are received in the
// background (Web app is closed or not in browser tab) then you should
// implement this optional method.
// https://firebase.google.com/docs/cloud-messaging/js/receive#handle-messages-when-your-web-app-is-in-the-background
messaging.onBackgroundMessage(function(payload) {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  // Customize notification here
  const notificationTitle = payload.data.title;
  const notificationOptions = {
    body: payload.data.body,
    icon: payload.data.icon,
    data: {
      url: payload.data.url
    }
  };

  self.registration.showNotification(notificationTitle,
    notificationOptions);
});

// Optional: Handle notification clicks
self.addEventListener('notificationclick', function(event) {
  event.notification.close();

  const urlToOpen = event.notification.data.url || '/';

  event.waitUntil(clients.matchAll({
    type: 'window',
    includeUncontrolled: true
  }).then(function(clientList) {
    // If a window for this site is already open, focus it.
    for (let i = 0; i < clientList.length; i++) {
      let client = clientList[i];
      if (client.url === urlToOpen && 'focus' in client) {
        return client.focus();
      }
    }
    // Otherwise, open a new window.
    if (clients.openWindow) {
      return clients.openWindow(urlToOpen);
    }
  }));
});
