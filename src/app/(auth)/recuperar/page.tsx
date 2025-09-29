

"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Icons } from "@/components/icons";
import Link from "next/link";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { auth } from "@/lib/firebase";
import { sendPasswordResetEmail } from "firebase/auth";

export default function RecoverPage() {
    const [submitted, setSubmitted] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const { toast } = useToast();

    const handleRecover = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsSending(true);

        const formData = new FormData(e.currentTarget);
        const email = formData.get("email") as string;

        try {
            await sendPasswordResetEmail(auth, email);
            setSubmitted(true);
        } catch (error: any) {
            console.error("Error sending password reset email:", error);
            // For security reasons, don't reveal if the user exists or not.
            // Just show a generic success message.
            // We'll still handle the error internally for debugging.
            if (error.code === "auth/user-not-found") {
                 // Silently handle the error, but show success to the user
                 setSubmitted(true);
            } else {
                 toast({
                    variant: "destructive",
                    title: "Erro ao enviar e-mail",
                    description: "Ocorreu um erro. Tente novamente.",
                });
            }
        } finally {
            setIsSending(false);
        }
    };

  return (
    <Card className="w-full max-w-sm rounded-2xl">
      <CardHeader className="text-center space-y-2">
        <Icons.logo className="w-12 h-12 mx-auto text-primary" />
        <CardTitle className="text-2xl font-bold">Esqueceu a Senha?</CardTitle>
        <CardDescription>
          {submitted ? "Se existir uma conta, um link de recuperação foi enviado." : "Não se preocupe, enviaremos instruções de redefinição."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!submitted ? (
            <form onSubmit={handleRecover} className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" name="email" type="email" placeholder="m@exemplo.com" required disabled={isSending} />
                </div>
                <Button type="submit" className="w-full" disabled={isSending}>
                    {isSending ? "Enviando..." : "Enviar Link de Redefinição"}
                </Button>
            </form>
        ) : (
            <div className="text-center">
                <p className="text-muted-foreground">Por favor, verifique sua caixa de entrada (e a pasta de spam) para os próximos passos.</p>
            </div>
        )}
      </CardContent>
      <CardFooter className="text-sm text-center block">
        <Link href="/entrar" className="underline hover:text-primary">
            &larr; Voltar para o Login
        </Link>
      </CardFooter>
    </Card>
  );
}
