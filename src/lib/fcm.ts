
"use client";
import { initializeApp, getApps } from "firebase/app";
import { getMessaging, isSupported, getToken, deleteToken, onMessage, Unsubscribe } from "firebase/messaging";
import { db } from "./firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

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
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  if (!(await isSupported())) return null;

  const reg = await navigator.serviceWorker.register("/firebase-messaging-sw.js", { scope: "/" });
  // Garante que está ativo (evita race condition)
  await navigator.serviceWorker.ready;
  return reg;
}

/** 2) Depois do SW pronto: pede permissão e obtém token, depois salva no Firestore */
export async function requestFcmToken(reg: ServiceWorkerRegistration | null, userId?: string | null): Promise<string | null> {
  if (!reg) return null;
  if (!("Notification" in window)) return null;

  const perm = await Notification.requestPermission();
  if (perm !== "granted") {
      console.log("Permissão de notificação não concedida.");
      return null;
  };

  // CORREÇÃO: Adicionada a VAPID key diretamente.
  const vapidKey = "BFEJjIunqTY6hQbq9sCTUNaYjA8vHE4g7Q_Tq6wLz9FfC41DqSg6T5B-_mD4jH_e3j3n-J-PcjxVim4fWpcLNYg";
  if (!vapidKey) {
        console.error("VAPID key para o FCM não encontrada.");
        return null;
  }
  const msg = getMessaging(app);

  // Opcional: garantir token novo em pós-deploy para evitar tokens desatualizados
  try { await deleteToken(msg); } catch {}

  const token = await getToken(msg, {
    vapidKey,
    serviceWorkerRegistration: reg,
  });

   if (token) {
        console.log('FCM Token obtido:', token);
        // Monta o payload SEM undefined, usando addDoc para ID automático
        const data: Record<string, any> = {
            token: token,
            userId: userId ?? null, // Garante que nunca seja undefined
            createdAt: serverTimestamp(),
            platform: "web",
        };
        // CORREÇÃO: Nome da coleção corrigido para "fcm_tokens"
        await addDoc(collection(db, "fcm_tokens"), data);
    }

  return token;
}

/** 3) Handler de foreground (toast) */
export function attachForegroundHandler(callback: (payload: any) => void): Unsubscribe {
    const msg = getMessaging(app);
    return onMessage(msg, (payload) => {
        console.log("FCM foreground:", payload);
        callback(payload);
    });
}
