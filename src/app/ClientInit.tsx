
"use client";

import { useEffect, useRef } from "react";
import { registerFcmSW, requestFcmToken, attachForegroundHandler } from "@/lib/fcm";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";

export default function ClientInit() {
  const { currentUserId } = useAuth();
  const { toast } = useToast();
  const initRef = useRef(false); // Flag para prevenir execução dupla

  useEffect(() => {
    // Garante que a inicialização ocorra apenas uma vez, mesmo em Strict Mode
    if (initRef.current) return;
    initRef.current = true;

    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
        return;
    }
    
    const foregroundCallback = (payload: any) => {
        const title = payload.notification?.title ?? "Nova Notificação";
        const description = payload.notification?.body ?? "";
        
        toast({
            title: title,
            description: description,
        });
    };

    (async () => {
        const reg = await registerFcmSW();
        const token = await requestFcmToken(reg, currentUserId);
        if (token) {
            console.log("FCM Token obtido:", token);
        }
        attachForegroundHandler(foregroundCallback);
    })().catch(console.error);
    
  }, [currentUserId, toast]);

  return null;
}
