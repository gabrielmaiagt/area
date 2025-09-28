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

export default function RecoverPage() {
    const [submitted, setSubmitted] = useState(false);

    const handleRecover = (e: React.FormEvent) => {
        e.preventDefault();
        // TODO: Implement actual password recovery logic with Firebase
        setSubmitted(true);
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
                    <Input id="email" type="email" placeholder="m@exemplo.com" required />
                </div>
                <Button type="submit" className="w-full">
                    Enviar Link de Redefinição
                </Button>
            </form>
        ) : (
            <div className="text-center">
                <p className="text-muted-foreground">Por favor, verifique sua caixa de entrada para os próximos passos.</p>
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
