

"use client"

import { useEffect, useState } from "react";
import { collection, query, orderBy, getDocs, writeBatch } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { BellRing, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { 
    AlertDialog, 
    AlertDialogAction, 
    AlertDialogCancel, 
    AlertDialogContent, 
    AlertDialogDescription, 
    AlertDialogFooter, 
    AlertDialogHeader, 
    AlertDialogTitle, 
    AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";

type Notification = {
    id: string;
    title: string;
    message: string;
    createdAt: any;
}

function NotificationSkeleton() {
    return (
        <div className="flex items-start gap-4 p-4 border-b">
            <Skeleton className="h-8 w-8 mt-1 rounded-full" />
            <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-1/4 mt-1" />
            </div>
        </div>
    )
}


export default function NotificationsPage() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();

    useEffect(() => {
        const fetchNotifications = async () => {
            setLoading(true);
            try {
                const notificationsCollection = collection(db, "notifications");
                const q = query(notificationsCollection, orderBy("createdAt", "desc"));
                const querySnapshot = await getDocs(q);
                const notificationsList = querySnapshot.docs.map(doc => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        title: data.title,
                        message: data.message,
                        createdAt: data.createdAt,
                    } as Notification;
                });
                setNotifications(notificationsList);
            } catch (error) {
                console.error("Error fetching notifications:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchNotifications();
    }, []);
    
    const handleClearAll = async () => {
        try {
            const notificationsCollection = collection(db, "notifications");
            const snapshot = await getDocs(notificationsCollection);

            if (snapshot.empty) {
                toast({ title: "Nenhuma notificação para limpar." });
                return;
            }

            const batch = writeBatch(db);
            snapshot.docs.forEach(doc => {
                batch.delete(doc.ref);
            });
            await batch.commit();

            setNotifications([]);
            toast({ title: "Notificações limpas!", description: "Todas as notificações foram removidas." });
        } catch (error) {
            console.error("Error clearing notifications:", error);
            toast({ variant: "destructive", title: "Erro", description: "Não foi possível limpar as notificações." });
        }
    }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-3xl font-bold">Notificações</h1>
         <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" disabled={notifications.length === 0 || loading}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Limpar Tudo
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Limpar todas as notificações?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Esta ação não pode ser desfeita. Todas as notificações serão excluídas permanentemente.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={handleClearAll} className="bg-destructive hover:bg-destructive/90">
                        Sim, Limpar
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
      </div>
      <p className="text-muted-foreground mt-2">Aqui está uma lista de todas as suas notificações.</p>
      
      <Card className="mt-6">
        <CardContent className="p-0">
             {loading ? (
                <div className="divide-y">
                    <NotificationSkeleton />
                    <NotificationSkeleton />
                    <NotificationSkeleton />
                </div>
             ) : notifications.length > 0 ? (
                <div className="divide-y">
                    {notifications.map(notification => {
                        const formattedDate = notification.createdAt?.toDate ? formatDistanceToNow(notification.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : 'agora';
                        return (
                             <div key={notification.id} className="flex items-start gap-4 p-4 hover:bg-muted/50">
                                <div className="p-2 bg-primary/10 rounded-full mt-1">
                                    <BellRing className="h-4 w-4 text-primary" />
                                </div>
                                <div className="flex-1">
                                    <h3 className="font-semibold">{notification.title}</h3>
                                    <p className="text-sm text-muted-foreground">{notification.message}</p>
                                    <p className="text-xs text-muted-foreground/80 mt-1">{formattedDate}</p>
                                </div>
                            </div>
                        )
                    })}
                </div>
             ) : (
                <div className="text-center py-16 text-muted-foreground">
                    <p>Nenhuma notificação encontrada.</p>
                </div>
             )}
        </CardContent>
      </Card>

    </div>
  );
}
