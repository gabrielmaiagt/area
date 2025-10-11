// Este ficheiro é intencionalmente quase vazio.
// A biblioteca do Firebase Messaging irá preenchê-lo dinamicamente em memória
// quando for importada.

// Importa os scripts do Firebase. O 'self' refere-se ao próprio service worker.
self.importScripts("https://www.gstatic.com/firebasejs/9.6.1/firebase-app-compat.js");
self.importScripts("https://www.gstatic.com/firebasejs/9.6.1/firebase-messaging-compat.js");

// A configuração do Firebase é lida a partir do URL.
// O SDK procura por estes parâmetros na query string do URL do service worker.
// Ex: /firebase-messaging-sw.js?apiKey=...&authDomain=...
const urlParams = new URLSearchParams(self.location.search);
const firebaseConfig = Object.fromEntries(urlParams.entries());

if (firebaseConfig.apiKey) {
  // Inicializa o app Firebase no service worker com a configuração recebida.
  firebase.initializeApp(firebaseConfig);

  // Obtém a instância do Messaging.
  const messaging = firebase.messaging();

  // Opcional: Manipulador para quando a notificação é recebida com a app em segundo plano.
  // Permite personalizar o que acontece antes de a notificação ser mostrada.
  messaging.onBackgroundMessage((payload) => {
    console.log('[firebase-messaging-sw.js] Received background message ', payload);

    // Personalize a notificação aqui.
    const notificationTitle = payload.notification.title;
    const notificationOptions = {
      body: payload.notification.body,
      icon: '/logo.png' // Ícone padrão
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });
}
