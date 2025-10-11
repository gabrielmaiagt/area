
"use client"

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Send, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { MultiSelect, type MultiSelectOption } from "@/components/ui/multi-select";

type User = {
    id: string;
    name: string;
    email: string;
}

export default function AdminSendEmailPage() {
    const { toast } = useToast();
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [sendTo, setSendTo] = useState("all");
    const [allUsers, setAllUsers] = useState<MultiSelectOption[]>([]);
    const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
    const [loadingUsers, setLoadingUsers] = useState(false);

    useEffect(() => {
        const fetchUsers = async () => {
            setLoadingUsers(true);
            try {
                const usersCollection = collection(db, "users");
                const q = query(usersCollection, orderBy("name"));
                const snapshot = await getDocs(q);
                const usersList = snapshot.docs.map(doc => {
                    const data = doc.data();
                    return {
                        value: doc.id,
                        label: `${data.name} <${data.email}>`,
                    };
                });
                setAllUsers(usersList);
            } catch (error) {
                toast({ variant: "destructive", title: "Erro ao carregar usuários" });
            } finally {
                setLoadingUsers(false);
            }
        };
        fetchUsers();
    }, [toast]);

    const handleSendEmail = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!subject.trim() || !message.trim()) {
            toast({
                variant: "destructive",
                title: "Campos obrigatórios",
                description: "Por favor, preencha o assunto e a mensagem.",
            });
            return;
        }

        if (sendTo === 'selected' && selectedUsers.length === 0) {
            toast({
                variant: "destructive",
                title: "Nenhum usuário selecionado",
                description: "Por favor, selecione pelo menos um usuário para enviar o e-mail.",
            });
            return;
        }

        setIsSending(true);
        
        const payload = {
            subject,
            message,
            userIds: sendTo === 'selected' ? selectedUsers : undefined,
        };

        try {
            const response = await fetch('/api/send-bulk-email', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Ocorreu um erro desconhecido.');
            }

            toast({
                title: "E-mails na fila para envio!",
                description: result.message || "A sua mensagem está a ser processada.",
            });
            setSubject("");
            setMessage("");
            setSelectedUsers([]);

        } catch (err: any) {
            console.error("Error sending bulk email: ", err);
            setError(err.message);
            toast({
                variant: "destructive",
                title: "Erro ao Enviar",
                description: err.message || "Não foi possível enviar a campanha de e-mail.",
            });
        } finally {
            setIsSending(false);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold">Enviar Email em Massa</h1>
                <p className="text-muted-foreground">
                    Envie uma mensagem de e-mail para todos os utilizadores registados na plataforma.
                </p>
            </div>

            <form onSubmit={handleSendEmail}>
                <Card className="max-w-3xl">
                    <CardHeader>
                        <CardTitle>Compor E-mail</CardTitle>
                        <CardDescription>Esta mensagem será enviada para o e-mail de cada utilizador.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="space-y-2">
                             <Label>Destinatários</Label>
                             <RadioGroup value={sendTo} onValueChange={setSendTo} className="flex items-center gap-6">
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="all" id="all" />
                                    <Label htmlFor="all">Todos os usuários</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="selected" id="selected" />
                                    <Label htmlFor="selected">Selecionar usuários</Label>
                                </div>
                            </RadioGroup>
                        </div>
                        
                        {sendTo === 'selected' && (
                            <div className="space-y-2">
                                <Label htmlFor="users">Selecionar Usuários</Label>
                                <MultiSelect
                                    id="users"
                                    options={allUsers}
                                    selected={selectedUsers}
                                    onChange={setSelectedUsers}
                                    placeholder="Selecione os usuários..."
                                    loading={loadingUsers}
                                />
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="subject">Assunto</Label>
                            <Input 
                                id="subject" 
                                placeholder="Anúncio importante sobre a plataforma" 
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                                disabled={isSending}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="message">Mensagem</Label>
                            <Textarea
                                id="message"
                                placeholder="Escreva a sua mensagem aqui. Você pode usar HTML para formatar o texto."
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                disabled={isSending}
                                rows={12}
                            />
                        </div>
                        {error && (
                            <Alert variant="destructive">
                                <AlertTriangle className="h-4 w-4" />
                                <AlertTitle>Falha na API</AlertTitle>
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        )}
                    </CardContent>
                    <CardFooter>
                        <Button type="submit" disabled={isSending || (sendTo === 'selected' && loadingUsers)}>
                            {isSending ? "Enviando..." : <>
                                <Send className="mr-2 h-4 w-4" />
                                Enviar E-mail
                            </>}
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </div>
    );
}
