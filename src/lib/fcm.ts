
"use client";
import { initializeApp, getApps } from "firebase/app";
import { getMessaging, isSupported, getToken, deleteToken, onMessage } from "firebase/messaging";
import { db } from "./firebase";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

const cfg = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
};
const app = getApps().length ? getApps()[0]! : initializeApp(cfg);

/** 1) Registra o SW com escopo "/" e espera ficar pronto */
export async function registerFcmSW(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !(await isSupported())) {
    console.log("FCM not supported.");
    return null;
  }
  
  const reg = await navigator.serviceWorker.register("/firebase-messaging-sw.js", { scope: "/" });
  
  // Garante que está ativo (evita race)
  await navigator.serviceWorker.ready;
  return reg;
}

/** 2) Depois do SW pronto: pede permissão e obtém token */
export async function requestFcmToken(reg: ServiceWorkerRegistration | null, userId: string) {
  if (!reg || !userId) return null;
  if (!("Notification" in window)) return null;

  const perm = await Notification.requestPermission();
  if (perm !== "granted") {
      console.log("Notification permission not granted.");
      return null;
  };

  const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY!;
   if (!vapidKey) {
        console.error("VAPID key para o FCM não encontrada nas variáveis de ambiente.");
        return null;
    }
  const msg = getMessaging(app);

  // opcional: garantir token novo em pós-deploy
  try { await deleteToken(msg); } catch {}

  const token = await getToken(msg, {
    vapidKey,
    serviceWorkerRegistration: reg,
  });

   if (token) {
        console.log('FCM Token obtido:', token);
        const tokenRef = doc(db, "fcm_tokens", token);
        await setDoc(tokenRef, {
            uid: userId,
            token: token,
            createdAt: serverTimestamp(),
        }, { merge: true });
    }

  return token;
}

/** 3) Handler de foreground (toast) */
export function attachForegroundHandler(callback: (payload: any) => void) {
    isSupported().then(supported => {
        if (!supported) return;
        const msg = getMessaging(app);
        onMessage(msg, (payload) => {
            console.log("FCM foreground:", payload);
            callback(payload);
        });
    });
}
