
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
    // Attach foreground handler immediately to catch any incoming messages
    attachForegroundHandler((payload) => {
        if (payload.notification) {
            toast({
                title: payload.notification.title,
                description: payload.notification.body,
            });
        }
    });
  }, [toast]);
  
  useEffect(() => {
    // This effect handles the registration and token request logic
    if (currentUserId) {
        (async () => {
            const reg = await registerFcmSW();
            if (reg) {
                // Check if we should prompt for permission
                const permissionRequested = localStorage.getItem('pushPermissionRequested');
                if (!permissionRequested) {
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
                                        toast({ variant: "destructive", title: "Falha", description: "Não foi possível ativar as notificações."})
                                    }
                                }}>
                                    Ativar
                                </Button>
                            ),
                            duration: 15000,
                        });
                        localStorage.setItem('pushPermissionRequested', 'true');
                    }, 5000);
                } else if (Notification.permission === 'granted') {
                    // If permission is already granted, just get the token silently
                    await requestFcmToken(reg, currentUserId);
                }
            }
        })().catch(console.error);
    }
  }, [currentUserId, toast]);

  return null;
}
