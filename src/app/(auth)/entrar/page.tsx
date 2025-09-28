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

export default function LoginPage() {
  const router = useRouter();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement actual login logic with Firebase
    // On success, redirect to the feed
    router.push("/inicio");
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
            <Button variant="outline" className="w-full">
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
              Ou continue com
            </span>
          </div>
        </div>
        <form onSubmit={handleLogin} className="space-y-4">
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
      <CardFooter className="text-sm text-center block">
          Não tem uma conta?{" "}
          <Link href="/registrar" className="underline hover:text-primary">
            Cadastre-se
          </Link>
      </CardFooter>
    </Card>
  );
}
