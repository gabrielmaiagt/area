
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
import Link from "next/link";
import { useRouter } from "next/navigation";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsLoggingIn(true);
      try {
        const usersRef = collection(db, "users");
        const q = query(usersRef, where("email", "==", email));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            toast({
                variant: "destructive",
                title: "Erro no Login",
                description: "Email ou senha inválidos. Por favor, tente novamente.",
            });
            setIsLoggingIn(false);
            return;
        }

        const userDoc = querySnapshot.docs[0];
        const userData = userDoc.data();

        if (userData.password !== password) {
             toast({
                variant: "destructive",
                title: "Erro no Login",
                description: "Email ou senha inválidos. Por favor, tente novamente.",
            });
            setIsLoggingIn(false);
            return;
        }

        // Login bem-sucedido
        // Em um app real, você criaria uma sessão segura (ex: com JWT).
        // Aqui, para fins de demonstração, simplesmente redirecionamos.
        // A aplicação continuará a usar o '12345-placeholder' como ID do usuário.
        localStorage.setItem("currentUserId", userDoc.id);

        router.push("/inicio");

      } catch (error: any) {
        console.error("Error during Firestore login:", error);
         toast({
            variant: "destructive",
            title: "Erro no Servidor",
            description: "Ocorreu um erro inesperado. Tente novamente mais tarde.",
        });
      } finally {
        // Não definimos setIsLoggingIn(false) aqui para o caso de sucesso,
        // pois a página será redirecionada.
      }
  }


  return (
    <Card className="w-full max-w-sm rounded-2xl">
      <CardHeader className="text-center space-y-2">
        { /* eslint-disable-next-line @next/next/no-img-element */ }
        <img src="https://i.postimg.cc/qRMw2F8T/logo-escura.png" alt="Fluxo de Pagina Logo" className="w-12 h-12 mx-auto text-primary" />
        <CardTitle className="text-2xl font-bold">Bem-vindo ao Fluxo de Pagina</CardTitle>
        <CardDescription>
          Faça login para acessar sua comunidade.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-card px-2 text-muted-foreground">
              Entre com seu email
            </span>
          </div>
        </div>
        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="m@exemplo.com" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={isLoggingIn} />
          </div>
          <div className="space-y-2">
            <div className="flex items-center">
              <Label htmlFor="password">Senha</Label>
              <Link href="/recuperar" className="ml-auto inline-block text-sm underline hover:text-primary">
                Esqueceu a senha?
              </Link>
            </div>
            <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} disabled={isLoggingIn} />
          </div>
          <Button type="submit" className="w-full" disabled={isLoggingIn}>
            {isLoggingIn ? "Entrando..." : "Entrar"}
          </Button>
        </form>
      </CardContent>
        <CardFooter className="text-center text-sm text-muted-foreground block">
            Não tem conta ainda?{' '}
            <Link href="/cadastrar" className="underline hover:text-primary">
                Cadastre-se
            </Link>
        </CardFooter>
    </Card>
  );
}
