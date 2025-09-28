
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
import { db } from "@/lib/firebase";
import { collection, addDoc, query, where, getDocs, serverTimestamp } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!name.trim() || !email.trim() || !password.trim()) {
           toast({
            variant: "destructive",
            title: "Campos obrigatórios",
            description: "Por favor, preencha todos os campos.",
        });
        return;
      }
      setIsRegistering(true);
      
      try {
        // Verificar se o email já existe
        const usersRef = collection(db, "users");
        const q = query(usersRef, where("email", "==", email));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
            toast({
                variant: "destructive",
                title: "Erro no Cadastro",
                description: "Este endereço de e-mail já está em uso.",
            });
            setIsRegistering(false);
            return;
        }

        // Criar novo usuário no Firestore com senha em texto simples
        const docRef = await addDoc(usersRef, {
            name: name,
            email: email,
            password: password, // AVISO: Armazenando senha em texto simples
            role: email === "admin@exemplo.com" ? "Admin" : "Usuário",
            status: "Ativo",
            createdAt: serverTimestamp(),
            bio: "Bem-vindo(a) ao meu perfil!",
            avatarId: "profile-avatar-large",
            likedPosts: [],
            savedPosts: [],
            enrolledCourses: [],
        });

        // Simular login e redirecionar
        // Em um app real, você criaria uma sessão aqui.
        // Por agora, vamos usar o ID estático para demonstração.
        localStorage.setItem("currentUserId", docRef.id);
        
        toast({
            title: "Bem-vindo(a)!",
            description: "Sua conta foi criada com sucesso.",
        });
        
        router.push("/inicio");

      } catch (error: any) {
        console.error("Error during registration:", error);
        toast({
            variant: "destructive",
            title: "Erro no Cadastro",
            description: "Ocorreu um erro inesperado. Tente novamente.",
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
          Junte-se à comunidade Fluxo de Pagina hoje mesmo.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleRegister} className="space-y-4">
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
