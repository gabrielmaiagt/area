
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
import { doc, setDoc, addDoc, collection } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";


export default function RegisterPage() {
    const router = useRouter();
    const { toast } = useToast();

    const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const name = formData.get("name") as string;
        const email = formData.get("email") as string;
        const password = formData.get("password") as string;

        try {
            // This is a placeholder for user creation as Auth has been removed.
            // In a real scenario, you'd integrate an auth provider here.
            // We use addDoc to auto-generate a unique ID for the new user.
            const newUserRef = await addDoc(collection(db, "users"), {
                name: name,
                email: email,
                role: "Usuário", // Default role
                createdAt: new Date().toISOString(),
                bio: `Bem-vindo ao meu perfil! Eu sou ${name}.`,
                avatarId: "profile-avatar-large",
                likedPosts: [],
                savedPosts: [],
            });
            
            // We can update the document with its own ID if needed for queries.
            await setDoc(doc(db, "users", newUserRef.id), { uid: newUserRef.id }, { merge: true });


            // On success, redirect to the feed
            router.push("/inicio");

        } catch (error: any) {
            console.error("Error during registration:", error);
            toast({
                variant: "destructive",
                title: "Erro no Cadastro",
                description: error.message || "Não foi possível criar a conta. Por favor, tente novamente.",
            });
        }
    };

  return (
    <Card className="w-full max-w-sm rounded-2xl">
      <CardHeader className="text-center space-y-2">
        <Icons.logo className="w-12 h-12 mx-auto text-primary" />
        <CardTitle className="text-2xl font-bold">Criar uma Conta</CardTitle>
        <CardDescription>
          Junte-se à comunidade para começar a aprender e se conectar.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button variant="outline" className="w-full">
            <Icons.google className="mr-2 h-4 w-4" />
            Cadastrar com Google
        </Button>
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-card px-2 text-muted-foreground">
              Ou continue com
            </span>
          </div>
        </div>
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome Completo</Label>
            <Input id="name" name="name" type="text" placeholder="John Doe" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" placeholder="m@exemplo.com" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <Input id="password" name="password" type="password" required />
          </div>
          <Button type="submit" className="w-full">
            Criar Conta
          </Button>
        </form>
      </CardContent>
      <CardFooter className="text-sm text-center block">
          Já tem uma conta?{" "}
          <Link href="/entrar" className="underline hover:text-primary">
            Entrar
          </Link>
      </CardFooter>
    </Card>
  );
}
