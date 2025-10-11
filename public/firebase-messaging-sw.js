
// Import a versão compatível dos scripts do Firebase que funcionam bem em Service Workers
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/9.23.0/firebase-messaging-compat.js");

// O Service Worker não tem acesso a variáveis de ambiente.
// A configuração do Firebase será passada através de parâmetros de busca na URL quando o SW for registrado.
const urlParams = new URLSearchParams(location.search);
const firebaseConfig = {
  apiKey: urlParams.get('apiKey'),
  authDomain: urlParams.get('authDomain'),
  projectId: urlParams.get('projectId'),
  storageBucket: urlParams.get('storageBucket'),
  messagingSenderId: urlParams.get('messagingSenderId'),
  appId: urlParams.get('appId'),
};

// Inicializa o Firebase com a configuração recebida
// A verificação `firebase.apps.length` previne a reinicialização se o SW for reativado
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

// Obtém a instância do serviço de mensagens
const messaging = firebase.messaging();

// Adiciona um listener para mensagens recebidas enquanto o site está em segundo plano
messaging.onBackgroundMessage((payload) => {
  console.log(
    "[firebase-messaging-sw.js] Received background message ",
    payload
  );

  // Extrai os dados da notificação do payload.
  // Prioriza o objeto `notification`, mas usa `data` como fallback.
  const notificationTitle = payload.notification?.title || payload.data?.title || "Nova Notificação";
  const notificationOptions = {
    body: payload.notification?.body || payload.data?.body || "Você tem uma nova mensagem.",
    icon: payload.notification?.icon || payload.data?.icon || "/logo.png",
    // Armazena a URL no campo 'data' para uso posterior no evento 'notificationclick'
    data: { 
      url: payload.fcmOptions?.link || payload.data?.link || self.location.origin 
    }, 
  };

  // Exibe a notificação para o usuário
  self.registration.showNotification(notificationTitle, notificationOptions);
});

// Adiciona um listener para quando o usuário clica na notificação
self.addEventListener("notificationclick", (event) => {
  console.log("[firebase-messaging-sw.js] Notification click Received.", event.notification.data);

  // Fecha a notificação
  event.notification.close();

  const urlToOpen = event.notification.data?.url || self.location.origin;

  // Pede ao navegador para focar numa janela existente do site ou abrir uma nova
  event.waitUntil(
    clients.matchAll({ type: "window" }).then((clientsArr) => {
      const hadWindowToFocus = clientsArr.some((windowClient) =>
        windowClient.url === urlToOpen ? (windowClient.focus(), true) : false
      );

      if (!hadWindowToFocus) {
        clients.openWindow(urlToOpen).then((windowClient) =>
          windowClient ? windowClient.focus() : null
        );
      }
    })
  );
});

