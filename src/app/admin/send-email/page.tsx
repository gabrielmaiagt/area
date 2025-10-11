
"use client"

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Send } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";

export default function AdminSendEmailPage() {
    const { toast } = useToast();
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSendEmail = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if(!subject.trim() || !message.trim()) {
            toast({
                variant: "destructive",
                title: "Campos obrigatórios",
                description: "Por favor, preencha o assunto e a mensagem.",
            });
            return;
        }

        setIsSending(true);
        
        try {
            const response = await fetch('/api/send-bulk-email', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ subject, message }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Ocorreu um erro desconhecido.');
            }

            toast({
                title: "E-mails na fila para envio!",
                description: result.message || "A sua mensagem está a ser processada e será enviada a todos os utilizadores.",
            });
            setSubject("");
            setMessage("");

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
                    <CardContent className="space-y-4">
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
                        <Button type="submit" disabled={isSending}>
                            {isSending ? "Enviando para todos..." : <>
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
