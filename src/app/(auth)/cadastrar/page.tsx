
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
import { useRouter } from "next/navigation";
import { auth, db } from "@/lib/firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);

  const handleUserSetup = async (user: any, name: string) => {
      const userRef = doc(db, "users", user.uid);
      
      const userRole = user.email === "admin@exemplo.com" ? "Admin" : "Usuário";

      await setDoc(userRef, {
        uid: user.uid,
        name: name,
        email: user.email,
        avatarUrl: user.photoURL, // Will be null for email/pass
        bio: "Bem-vindo(a) ao meu perfil!",
        role: userRole,
        status: "Ativo",
        createdAt: serverTimestamp(),
        likedPosts: [],
        savedPosts: [],
        enrolledCourses: [],
      });
      toast({
          title: "Bem-vindo(a)!",
          description: "Sua conta foi criada com sucesso.",
      });
      
      router.push("/inicio");
  }

  const handleEmailRegister = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!name.trim()) {
           toast({
            variant: "destructive",
            title: "Nome é obrigatório",
            description: "Por favor, preencha seu nome.",
        });
        return;
      }
      setIsRegistering(true);
      try {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        await handleUserSetup(result.user, name);
      } catch (error: any) {
        console.error("Error during email registration:", error);
        let description = "Ocorreu um erro. Tente novamente.";
        if (error.code === 'auth/email-already-in-use') {
            description = "Este endereço de e-mail já está em uso.";
        } else if (error.code === 'auth/weak-password') {
            description = "Sua senha deve ter pelo menos 6 caracteres.";
        }
         toast({
            variant: "destructive",
            title: "Erro no Cadastro",
            description: description,
        });
      } finally {
        setIsRegistering(false);
      }
  }

  return (
    <Card className="w-full max-w-sm rounded-2xl">
      <CardHeader className="text-center space-y-2">
        <Icons.logo className="w-12 h-12 mx-auto text-primary" />
        <CardTitle className="text-2xl font-bold">Crie sua Conta</CardTitle>
        <CardDescription>
          Junte-se à comunidade ConnectEd hoje mesmo.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleEmailRegister} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" placeholder="Seu nome completo" required value={name} onChange={(e) => setName(e.target.value)} disabled={isRegistering} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="m@exemplo.com" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={isRegistering} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <Input id="password" type="password" placeholder="Mínimo de 6 caracteres" required value={password} onChange={(e) => setPassword(e.target.value)} disabled={isRegistering} />
          </div>
          <Button type="submit" className="w-full" disabled={isRegistering}>
            {isRegistering ? "Criando conta..." : "Cadastrar"}
          </Button>
        </form>
      </CardContent>
       <CardFooter className="text-center text-sm text-muted-foreground block">
          Já tem uma conta?{' '}
          <Link href="/entrar" className="underline hover:text-primary">
              Entrar
          </Link>
      </CardFooter>
    </Card>
  );
}
