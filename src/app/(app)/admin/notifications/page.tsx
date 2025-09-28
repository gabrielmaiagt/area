

"use client"

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Send } from "lucide-react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

export default function AdminNotificationsPage() {
    const { toast } = useToast();
    const [title, setTitle] = useState("");
    const [message, setMessage] = useState("");
    const [isSending, setIsSending] = useState(false);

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
            await addDoc(collection(db, "notifications"), {
                title,
                message,
                createdAt: serverTimestamp(),
                readBy: [], // Array to store UIDs of users who have read it
            });

            toast({
                title: "Notificação enviada!",
                description: "A notificação foi enviada para os usuários.",
            });
            setTitle("");
            setMessage("");

        } catch (error) {
            console.error("Error sending notification: ", error);
             toast({
                variant: "destructive",
                title: "Erro ao enviar",
                description: "Não foi possível enviar a notificação.",
            });
        } finally {
            setIsSending(false);
        }
    };

    return (
        <div className="space-y-6">
             <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold">Enviar Notificações</h1>
                    <p className="text-muted-foreground">
                        Envie uma mensagem para todos os usuários da plataforma.
                    </p>
                </div>
            </div>

            <form onSubmit={handleSendNotification}>
                 <Card className="max-w-2xl">
                    <CardHeader>
                        <CardTitle>Compor Notificação</CardTitle>
                        <CardDescription>Esta mensagem será exibida no painel de notificações dos usuários.</CardDescription>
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
    )
}
