
// Import the Firebase scripts
importScripts("https://www.gstatic.com/firebasejs/9.15.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.15.0/firebase-messaging-compat.js");

// Define a configuração do Firebase diretamente no script.
// Esta é a maneira correta de fazer isso num Service Worker.
const firebaseConfig = {
  apiKey: "AIzaSyDf458xi83-IQMskiIJcmsy-HrLYrItRA4",
  authDomain: "studio-5790951349-d2e87.firebaseapp.com",
  projectId: "studio-5790951349-d2e87",
  storageBucket: "studio-5790951349-d2e87.firebasestorage.app",
  messagingSenderId: "150108774051",
  appId: "1:150108774051:web:eb6ae2c4aba6260f10e916",
};

// Inicializa o Firebase com a configuração
firebase.initializeApp(firebaseConfig);

// Obtém a instância do Messaging.
const messaging = firebase.messaging();

// Adiciona um manipulador para quando uma notificação é recebida
// enquanto o app está em segundo plano ou fechado.
messaging.onBackgroundMessage((payload) => {
  console.log(
    "[firebase-messaging-sw.js] Received background message ",
    payload
  );

  const notificationTitle = payload.data.title || "Nova Notificação";
  const notificationOptions = {
    body: payload.data.body,
    icon: payload.data.icon || "https://i.postimg.cc/qRMw2F8T/logo-escura.png", // Ícone de fallback
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});
