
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

firebase.initializeApp(firebaseConfig);

// Retrieve an instance of Firebase Messaging so that it can handle background
// messages.
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  console.log(
    '[firebase-messaging-sw.js] Received background message ',
    payload
  );
  
  // Customize notification here
  const notificationTitle = payload.data.title || 'Nova Notificação';
  const notificationOptions = {
    body: payload.data.body || 'Você tem uma nova mensagem.',
    icon: payload.data.icon || 'https://i.postimg.cc/qRMw2F8T/logo-escura.png',
    data: {
      url: payload.data.url || '/' // URL para abrir ao clicar
    }
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    
    const urlToOpen = event.notification.data.url || '/';

    event.waitUntil(
        clients.openWindow(urlToOpen)
    );
});
