
"use client";

import { getMessaging, getToken, onMessage, Unsubscribe } from "firebase/messaging";
import { app, db } from "./firebase";
import { doc, setDoc } from "firebase/firestore";

// Função para registrar o Service Worker
async function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    try {
      const firebaseConfigParams = new URLSearchParams({
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
        messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
      }).toString();
      
      const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${firebaseConfigParams}`);
      console.log('Service Worker registrado com sucesso, escopo:', registration.scope);
      return registration;
    } catch (error) {
      console.error('Falha ao registrar o Service Worker:', error);
      return null;
    }
  }
  return null;
}

// Chamar o registro assim que o módulo for carregado no cliente
if (typeof window !== 'undefined') {
  registerServiceWorker();
}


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

// Lidar com mensagens recebidas enquanto o app está em primeiro plano
export const onForegroundMessage = (callback: (payload: any) => void): Unsubscribe => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
        const messaging = getMessaging(app);
        const unsubscribe = onMessage(messaging, (payload) => {
            console.log('Mensagem recebida em primeiro plano. ', payload);
            callback(payload);
        });
        return unsubscribe;
    }
    // Return a no-op function if messaging is not supported
    return () => {};
};
