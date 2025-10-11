// Import the Firebase app and messaging services
import { initializeApp } from "firebase/app";
import { getMessaging, onBackgroundMessage } from "firebase/messaging/sw";

// Your web app's Firebase configuration
const firebaseConfig = {
  "projectId": "studio-5790951349-d2e87",
  "appId": "1:150108774051:web:eb6ae2c4aba6260f10e916",
  "apiKey": "AIzaSyDf458xi83-IQMskiIJcmsy-HrLYrItRA4",
  "authDomain": "studio-5790951349-d2e87.firebaseapp.com",
  "messagingSenderId": "150108774051",
  "storageBucket": "studio-5790951349-d2e87.firebasestorage.app"
};

const app = initializeApp(firebaseConfig);
const messaging = getMessaging(app);

onBackgroundMessage(messaging, (payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  
  // If the payload already has a notification, let the browser handle it.
  // This prevents duplicate notifications.
  if (payload.notification) {
    return;
  }

  // Customize notification here
  const notificationTitle = payload.data?.title || 'Nova Notificação';
  const notificationOptions = {
    body: payload.data?.body || '',
    icon: payload.data?.icon || 'https://i.postimg.cc/qRMw2F8T/logo-escura.png', // Fallback icon
    data: {
        url: payload.data?.url || '/'
    }
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});


self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const urlToOpen = event.notification.data?.url || '/';

    event.waitUntil(
        clients.matchAll({
            type: "window",
        }).then((clientList) => {
            for (let i = 0; i < clientList.length; i++) {
                const client = clientList[i];
                if (client.url === urlToOpen && 'focus' in client) {
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow(urlToOpen);
            }
        })
    );
});
