
// O Service Worker para o Firebase Cloud Messaging.
// Este ficheiro DEVE estar na pasta /public.

// Importa os scripts necessários do Firebase.
importScripts('https://www.gstatic.com/firebasejs/9.15.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.15.0/firebase-messaging-compat.js');

// Obtém a configuração do Firebase dos parâmetros da URL.
const urlParams = new URLSearchParams(self.location.search);
const firebaseConfig = {
    apiKey: urlParams.get('apiKey'),
    authDomain: urlParams.get('authDomain'),
    projectId: urlParams.get('projectId'),
    storageBucket: urlParams.get('storageBucket'),
    messagingSenderId: urlParams.get('messagingSenderId'),
    appId: urlParams.get('appId'),
};

// Inicializa a aplicação Firebase.
firebase.initializeApp(firebaseConfig);

// Obtém a instância do Messaging.
const messaging = firebase.messaging();

// Adiciona um listener para quando uma notificação é recebida em segundo plano.
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  
  // Extrai o título e o corpo da notificação.
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.png' // Caminho para o ícone da notificação.
  };

  // Exibe a notificação usando a API de Notificações do navegador.
  self.registration.showNotification(notificationTitle, notificationOptions);
});
