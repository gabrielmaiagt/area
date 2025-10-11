
"use client";

import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { app, db } from "./firebase";
import { doc, setDoc } from "firebase/firestore";

export const requestPermissionAndGetToken = async (userId: string) => {
    // A verificação `typeof window` garante que este código só é executado no cliente
    if (typeof window === 'undefined' || !('Notification' in window)) {
        console.log("Este navegador não suporta notificações de desktop.");
        return null;
    }

    const messaging = getMessaging(app);

    // 1. Pedir permissão
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
        console.log('Permissão para notificações não foi concedida.');
        return null;
    }

    // 2. Obter o VAPID key do ambiente
    const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
    if (!vapidKey) {
        console.error("VAPID key for FCM not found in environment variables.");
        return null;
    }

    try {
        // 3. Obter o token
        const currentToken = await getToken(messaging, { vapidKey });

        if (currentToken) {
            // 4. Salvar o token no Firestore
            console.log('FCM Token obtido:', currentToken);
            const tokenRef = doc(db, "fcm_tokens", currentToken);
            await setDoc(tokenRef, {
                uid: userId,
                token: currentToken,
                createdAt: new Date().toISOString(),
            }, { merge: true });
            return currentToken;
        } else {
            console.log('Não foi possível obter o token de registro. A permissão foi concedida?');
            return null;
        }
    } catch (err) {
        console.error('Ocorreu um erro ao obter o token.', err);
        return null;
    }
};

// Opcional: Lidar com mensagens recebidas enquanto o app está em primeiro plano
export const onForegroundMessage = () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
        const messaging = getMessaging(app);
        onMessage(messaging, (payload) => {
            console.log('Mensagem recebida em primeiro plano. ', payload);
            // Você pode exibir uma notificação personalizada aqui, se desejar
            // Ex: new Notification(payload.notification.title, { body: payload.notification.body });
        });
    }
};
