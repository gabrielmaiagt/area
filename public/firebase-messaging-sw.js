// Importar os scripts do Firebase SDK.
// Estes nomes de ficheiro são fornecidos pela biblioteca do Firebase.
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

// A configuração do seu projeto Firebase.
// É seguro expor esta configuração, pois a segurança é gerida pelas Regras de Segurança do Firebase.
const firebaseConfig = {
  "projectId": "studio-5790951349-d2e87",
  "appId": "1:150108774051:web:eb6ae2c4aba6260f10e916",
  "apiKey": "AIzaSyDf458xi83-IQMskiIJcmsy-HrLYrItRA4",
  "authDomain": "studio-5790951349-d2e87.firebaseapp.com",
  "messagingSenderId": "150108774051",
  "storageBucket": "studio-5790951349-d2e87.firebasestorage.app"
};

// Inicializar a aplicação do Firebase no Service Worker.
firebase.initializeApp(firebaseConfig);

// Obter a instância do serviço de mensagens.
const messaging = firebase.messaging();

// Adicionar um manipulador para quando uma notificação é recebida em segundo plano.
messaging.onBackgroundMessage((payload) => {
  console.log(
    "[firebase-messaging-sw.js] Received background message ",
    payload
  );
  
  // Extrair o título e as opções da notificação do payload.
  const notificationTitle = payload.data.title;
  const notificationOptions = {
    body: payload.data.body,
    icon: payload.data.icon || "/logo.png", // Usar um ícone padrão se não for fornecido
  };

  // Exibir a notificação.
  self.registration.showNotification(notificationTitle, notificationOptions);
});
