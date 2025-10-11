
// Este ficheiro precisa estar na pasta `public` para funcionar como um Service Worker.

// Importar os scripts do Firebase. 
// A versão `9.0.0` é um exemplo; use a versão compatível com a do seu projeto.
importScripts("https://www.gstatic.com/firebasejs/9.6.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.6.1/firebase-messaging-compat.js");

// A configuração do seu projeto Firebase.
// Substitua pelos valores do seu projeto, mas mantenha-os como strings aqui.
const firebaseConfig = {
  apiKey: "AIzaSyDf458xi83-IQMskiIJcmsy-HrLYrItRA4",
  authDomain: "studio-5790951349-d2e87.firebaseapp.com",
  projectId: "studio-5790951349-d2e87",
  storageBucket: "studio-5790951349-d2e87.appspot.com",
  messagingSenderId: "150108774051",
  appId: "1:150108774051:web:eb6ae2c4aba6260f10e916",
};

// Inicializar o Firebase
firebase.initializeApp(firebaseConfig);

// Obter a instância do Messaging para lidar com as notificações em segundo plano.
const messaging = firebase.messaging();

messaging.onBackgroundMessage(function(payload) {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  
  // Personalizar a notificação
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.png' // Caminho para um ícone na sua pasta `public`
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
