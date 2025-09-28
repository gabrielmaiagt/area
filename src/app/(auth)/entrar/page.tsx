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
import { signInWithPopup } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();

  const handleGoogleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      // Check if user exists in Firestore
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        // Create a new user document in Firestore if it's their first time
        await setDoc(userRef, {
          uid: user.uid,
          name: user.displayName || user.email?.split('@')[0],
          email: user.email,
          avatarUrl: user.photoURL,
          bio: "Bem-vindo(a) ao meu perfil!",
          role: "Usuário",
          status: "Ativo",
          createdAt: serverTimestamp(),
          likedPosts: [],
          savedPosts: [],
        });
        toast({
            title: "Bem-vindo(a)!",
            description: "Sua conta foi criada com sucesso.",
        });
      }

      router.push("/inicio");

    } catch (error) {
      console.error("Error during Google login: ", error);
      toast({
        variant: "destructive",
        title: "Erro no Login",
        description: "Não foi possível fazer login com o Google. Tente novamente."
      })
    }
  };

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
            <Button variant="outline" className="w-full" onClick={handleGoogleLogin}>
            <Icons.google className="mr-2 h-4 w-4" />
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
        <form onSubmit={(e) => { e.preventDefault(); router.push("/inicio"); }} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="m@exemplo.com" required />
          </div>
          <div className="space-y-2">
            <div className="flex items-center">
              <Label htmlFor="password">Senha</Label>
              <Link href="/recuperar" className="ml-auto inline-block text-sm underline hover:text-primary">
                Esqueceu a senha?
              </Link>
            </div>
            <Input id="password" type="password" required />
          </div>
          <Button type="submit" className="w-full">
            Entrar
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
