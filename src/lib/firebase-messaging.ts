
"use client";

import { getMessaging, getToken, onMessage, Unsubscribe, isSupported } from "firebase/messaging";
import { app, db } from "./firebase";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

// Esta função foi descontinuada e substituída pela lógica em fcm.ts
// Mantendo o ficheiro para evitar quebras de importação, mas a sua lógica foi movida.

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

// Esta função foi descontinuada e substituída pela lógica em fcm.ts
export const requestPermissionAndGetToken = async (userId: string) => {
    console.warn("requestPermissionAndGetToken is deprecated. Please use the functions from /lib/fcm.ts");
    return null;
}

// Esta função foi descontinuada e substituída pela lógica em fcm.ts
export async function registerServiceWorker() {
    console.warn("registerServiceWorker is deprecated. Please use the functions from /lib/fcm.ts");
    return null;
}
