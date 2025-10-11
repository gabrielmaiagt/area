
"use client"

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Send, Trash2 } from "lucide-react";
import { collection, addDoc, serverTimestamp, getDocs, query, orderBy, deleteDoc, doc, writeBatch } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

type Notification = {
    id: string;
    title: string;
    message: string;
    createdAt: any;
};

function NotificationListSkeleton() {
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-2 flex-1">
                    <Skeleton className="h-5 w-1/2" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/4" />
                </div>
                <Skeleton className="h-9 w-9" />
            </div>
             <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-2 flex-1">
                    <Skeleton className="h-5 w-1/2" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/4" />
                </div>
                <Skeleton className="h-9 w-9" />
            </div>
        </div>
    )
}

export default function AdminNotificationsPage() {
    const { toast } = useToast();
    const [title, setTitle] = useState("");
    const [message, setMessage] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loadingNotifications, setLoadingNotifications] = useState(true);

    const fetchNotifications = async () => {
        setLoadingNotifications(true);
        try {
            const notificationsCollection = collection(db, "notifications");
            const q = query(notificationsCollection, orderBy("createdAt", "desc"));
            const snapshot = await getDocs(q);
            const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Notification));
            setNotifications(list);
        } catch (error) {
            console.error("Error fetching notifications:", error);
            toast({ variant: "destructive", title: "Erro ao buscar notificações." });
        } finally {
            setLoadingNotifications(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    const handleSendNotification = async (e: React.FormEvent) => {
        e.preventDefault();

        if(!title.trim() || !message.trim()) {
            toast({
                variant: "destructive",
                title: "Campos obrigatórios",
                description: "Por favor, preencha o título e a mensagem.",
            });
            return;
        }

        setIsSending(true);
        
        try {
            // 1. Create the in-app notification
            await addDoc(collection(db, "notifications"), {
                title,
                message,
                createdAt: serverTimestamp(),
                readBy: [],
            });

            // 2. Trigger the push notification API
            const response = await fetch('/api/send-push-notification', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ title, body: message }),
            });

            if (!response.ok) {
                const errorResult = await response.json();
                throw new Error(errorResult.error || 'Falha ao enviar notificações push.');
            }

            toast({
                title: "Notificação enviada!",
                description: "A notificação foi criada e as notificações push foram enviadas.",
            });
            setTitle("");
            setMessage("");
            fetchNotifications(); // Refresh list

        } catch (error) {
            console.error("Error sending notification: ", error);
             toast({
                variant: "destructive",
                title: "Erro ao enviar",
                description: (error as Error).message || "Não foi possível enviar a notificação.",
            });
        } finally {
            setIsSending(false);
        }
    };

    const handleDeleteNotification = async (notificationId: string) => {
        try {
            await deleteDoc(doc(db, "notifications", notificationId));
            toast({ title: "Notificação excluída!" });
            fetchNotifications(); // Refresh list
        } catch (error) {
            console.error("Error deleting notification: ", error);
            toast({ variant: "destructive", title: "Erro ao excluir." });
        }
    };
    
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold">Enviar Notificações</h1>
                    <p className="text-muted-foreground">
                        Envie uma mensagem para todos os usuários da plataforma.
                    </p>
                </div>

                <form onSubmit={handleSendNotification}>
                    <Card>
                        <CardHeader>
                            <CardTitle>Compor Notificação</CardTitle>
                            <CardDescription>Esta mensagem será exibida no painel de notificações e enviada como uma notificação push.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="title">Título</Label>
                                <Input 
                                    id="title" 
                                    placeholder="Ex: Novo curso disponível!" 
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    disabled={isSending}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="message">Mensagem</Label>
                                <Textarea
                                    id="message"
                                    placeholder="Descreva a novidade para os usuários..."
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    disabled={isSending}
                                    rows={5}
                                />
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button type="submit" disabled={isSending}>
                                {isSending ? "Enviando..." : <>
                                    <Send className="mr-2 h-4 w-4" />
                                    Enviar Notificação
                                </>}
                            </Button>
                        </CardFooter>
                    </Card>
                </form>
            </div>

            <div className="space-y-6">
                 <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-2xl font-bold">Notificações Enviadas</h1>
                        <p className="text-muted-foreground">
                            Gerencie as notificações que já foram enviadas.
                        </p>
                    </div>
                     <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="outline" disabled={notifications.length === 0 || loadingNotifications}>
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
                 <Card>
                    <CardContent className="p-4 space-y-4">
                         {loadingNotifications ? (
                            <NotificationListSkeleton />
                         ) : notifications.length > 0 ? (
                            notifications.map(notification => {
                                const formattedDate = notification.createdAt?.toDate ? formatDistanceToNow(notification.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : 'agora';
                                return (
                                    <div key={notification.id} className="flex items-center justify-between p-3 border rounded-lg">
                                        <div className="flex-1">
                                            <p className="font-semibold">{notification.title}</p>
                                            <p className="text-sm text-muted-foreground">{notification.message}</p>
                                            <p className="text-xs text-muted-foreground/80 mt-1">{formattedDate}</p>
                                        </div>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Excluir notificação?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        Esta ação não pode ser desfeita e removerá a notificação para todos os usuários.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDeleteNotification(notification.id)} className="bg-destructive hover:bg-destructive/90">
                                                        Excluir
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                )
                            })
                         ) : (
                            <div className="text-center text-muted-foreground py-8">
                                <p>Nenhuma notificação enviada ainda.</p>
                            </div>
                         )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
