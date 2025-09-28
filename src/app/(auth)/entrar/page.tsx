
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
import { auth, db, googleProvider } from "@/lib/firebase";
import { signInWithPopup, signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp, updateDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { FcGoogle } from "react-icons/fc";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleUserSetup = async (user: any) => {
      // Check if user exists in Firestore
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        // If user exists, just redirect
      } else {
        // Define o papel do usuário. Se for o email admin, define como Admin.
        const userRole = user.email === "admin@exemplo.com" ? "Admin" : "Usuário";

        // Create a new user document in Firestore if it's their first time
        await setDoc(userRef, {
          uid: user.uid,
          name: user.displayName || user.email?.split('@')[0],
          email: user.email,
          avatarUrl: user.photoURL,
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
      }
      
      router.push("/inicio");
  }

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await handleUserSetup(result.user);
    } catch (error) {
      console.error("Error during Google login: ", error);
      toast({
        variant: "destructive",
        title: "Erro no Login",
        description: "Não foi possível fazer login com o Google. Tente novamente."
      })
    } finally {
        setIsLoggingIn(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsLoggingIn(true);
      try {
        const result = await signInWithEmailAndPassword(auth, email, password);
        await handleUserSetup(result.user);
      } catch (error: any) {
        console.error("Error during email login:", error);
         toast({
            variant: "destructive",
            title: "Erro no Login",
            description: "Email ou senha inválidos. Por favor, tente novamente.",
        });
      } finally {
        setIsLoggingIn(false);
      }
  }


  return (
    <Card className="w-full max-w-sm rounded-2xl">
      <CardHeader className="text-center space-y-2">
        <Icons.logo className="w-12 h-12 mx-auto text-primary" />
        <CardTitle className="text-2xl font-bold">Bem-vindo ao ConnectEd</CardTitle>
        <CardDescription>
          Faça login para acessar sua comunidade.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-2">
            <Button variant="outline" className="w-full" onClick={handleGoogleLogin} disabled={isLoggingIn}>
            <FcGoogle className="mr-2 h-4 w-4" />
            Entrar com Google
            </Button>
        </div>
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-card px-2 text-muted-foreground">
              Ou entre com seu email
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

