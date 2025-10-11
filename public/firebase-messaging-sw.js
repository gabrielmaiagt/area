
// Importar os scripts do Firebase
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

// Configuração do Firebase
const firebaseConfig = {
    apiKey: "AIzaSyDf458xi83-IQMskiIJcmsy-HrLYrItRA4",
    authDomain: "studio-5790951349-d2e87.firebaseapp.com",
    projectId: "studio-5790951349-d2e87",
    storageBucket: "studio-5790951349-d2e87.firebasestorage.app",
    messagingSenderId: "150108774051",
    appId: "1:150108774051:web:eb6ae2c4aba6260f10e916"
};

// Inicializar o Firebase
const app = firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// Handler para mensagens em segundo plano
messaging.onBackgroundMessage((payload) => {
    console.log('[firebase-messaging-sw.js] Received background message ', payload);

    // Estratégia para evitar duplicados:
    // Se a aplicação já estiver visível, não mostramos a notificação push,
    // pois o handler de foreground (o "toast") já deve ter sido acionado.
    
    // 1. Verifica se temos acesso aos clientes (abas/janelas abertas)
    return self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true
    }).then((windowClients) => {
        // 2. Itera sobre as abas abertas
        for (let i = 0; i < windowClients.length; i++) {
            // 3. Se qualquer uma delas estiver visível, não fazemos nada.
            if (windowClients[i].visibilityState === 'visible') {
                console.log('[firebase-messaging-sw.js] App is in foreground, not showing notification.');
                return; // Interrompe a execução
            }
        }

        // 4. Se NENHUMA aba estiver visível, mostramos a notificação.
        // Extrai o título e o corpo da notificação do campo 'data' do payload.
        const notificationTitle = payload.data?.title || 'Nova Notificação';
        const notificationOptions = {
            body: payload.data?.body || 'Você tem uma nova mensagem.',
            icon: payload.data?.icon || '/logo-192.png',
            data: {
                url: payload.data?.url || '/' // URL para abrir ao clicar
            }
        };

        console.log('[firebase-messaging-sw.js] App is in background, showing notification.');
        return self.registration.showNotification(notificationTitle, notificationOptions);
    });
});

// Evento 'notificationclick' para lidar com cliques na notificação
self.addEventListener('notificationclick', (event) => {
    console.log('[firebase-messaging-sw.js] Notification click Received.', event.notification.data);

    event.notification.close(); // Fecha a notificação

    // Abre a URL especificada nos dados da notificação ou a página principal
    const urlToOpen = event.notification.data?.url || '/';

    // Procura por uma aba já aberta para focar nela, ou abre uma nova
    event.waitUntil(
        clients.matchAll({
            type: "window"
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
