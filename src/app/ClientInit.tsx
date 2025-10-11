
"use client";
import { useEffect } from "react";
import { registerFcmSW, requestFcmToken, attachForegroundHandler } from "@/lib/fcm";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";

export default function ClientInit() {
  const { currentUserId } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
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
    
    // Anexa o handler de foreground imediatamente
    const unsubscribe = attachForegroundHandler(foregroundCallback);

    (async () => {
        const reg = await registerFcmSW();
        
        const permissionRequested = localStorage.getItem('pushPermissionRequested');
        if (Notification.permission === 'default' && !permissionRequested) {
            setTimeout(() => {
                toast({
                    title: "Receba Notificações!",
                    description: "Ative as notificações para se manter atualizado com as novidades da plataforma.",
                    action: (
                        <Button onClick={async () => {
                            const token = await requestFcmToken(reg, currentUserId);
                            if(token) {
                                toast({ title: "Obrigado!", description: "Notificações ativadas."})
                            } else {
                                toast({ variant: "destructive", title: "Falha", description: "Não foi possível ativar as notificações. Verifique as permissões no seu navegador."})
                            }
                        }}>
                            Ativar
                        </Button>
                    ),
                    duration: 15000,
                });
                localStorage.setItem('pushPermissionRequested', 'true');
            }, 8000);
        } else if (Notification.permission === 'granted') {
            await requestFcmToken(reg, currentUserId);
        }
    })().catch(console.error);

    return () => {
        unsubscribe();
    };

  }, [currentUserId, toast]);

  return null;
}
