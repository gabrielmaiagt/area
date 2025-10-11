
"use client";

import { getMessaging, getToken, onMessage, Unsubscribe, isSupported } from "firebase/messaging";
import { app, db } from "./firebase";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

// Função para registrar o Service Worker
// Esta função deve ser chamada o mais cedo possível no ciclo de vida da aplicação.
export async function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    console.log("Service Worker não é suportado neste navegador.");
    return;
  }

  try {
    const firebaseConfigParams = new URLSearchParams({
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
      messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
    }).toString();
    
    // Registra o Service Worker especificando o escopo para a raiz do site.
    // Isto é crucial para que ele possa receber notificações para qualquer página.
    const registration = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${firebaseConfigParams}`, { scope: '/' });
    console.log('Service Worker registrado com sucesso, escopo:', registration.scope);
    return registration;
  } catch (error) {
    console.error('Falha ao registrar o Service Worker:', error);
    return null;
  }
}

export const requestPermissionAndGetToken = async (userId: string) => {
    // Verificações para garantir que o código só roda no cliente e o navegador tem suporte.
    if (typeof window === 'undefined' || !(await isSupported())) {
        console.log("Este navegador não suporta Firebase Messaging.");
        return null;
    }
    if (!("Notification" in window)) {
        console.log("Este navegador não suporta a API de Notificações.");
        return null;
    }
    
    // 1. Pedir permissão
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
        console.log('Permissão para notificações não foi concedida.');
        return null;
    }

    // 2. Obter o VAPID key do ambiente
    const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
    if (!vapidKey) {
        console.error("VAPID key para o FCM não encontrada nas variáveis de ambiente.");
        return null;
    }

    // 3. Obter o registo do Service Worker que já deve ter sido feito
    const registration = await navigator.serviceWorker.ready;

    try {
        const messaging = getMessaging(app);
        // 4. Obter o token, passando o serviceWorkerRegistration
        const currentToken = await getToken(messaging, { 
            vapidKey,
            serviceWorkerRegistration: registration,
        });

        if (currentToken) {
            // 5. Salvar o token no Firestore
            console.log('FCM Token obtido:', currentToken);
            const tokenRef = doc(db, "fcm_tokens", currentToken);
            await setDoc(tokenRef, {
                uid: userId,
                token: currentToken,
                createdAt: serverTimestamp(),
            }, { merge: true });
            return currentToken;
        } else {
            console.log('Não foi possível obter o token de registo. A permissão foi concedida?');
            return null;
        }
    } catch (err) {
        console.error('Ocorreu um erro ao obter o token.', err);
        return null;
    }
};

// Lidar com mensagens recebidas enquanto o app está em primeiro plano
export const onForegroundMessage = (callback: (payload: any) => void): Unsubscribe => {
    if (typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator) {
        isSupported().then(supported => {
            if (!supported) return () => {};
        });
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
