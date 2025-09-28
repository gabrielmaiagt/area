
"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Bell, Search, Settings, User, LogOut, Shield, BookOpen } from "lucide-react";
import Link from "next/link";
import { Input } from "../ui/input";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Icons } from "../icons";
import { MainNav } from "./main-nav";
import { useRouter } from "next/navigation";

export function Header() {
  const userAvatar = PlaceHolderImages.find(img => img.id === 'user-avatar-32');
  const router = useRouter();

  const handleLogout = () => {
    // TODO: Implement actual logout logic (e.g., clearing auth tokens)
    router.push('/entrar');
  };

  return (
    <header className="fixed top-0 z-40 w-full border-b bg-background/95 backdrop-blur-sm">
      <div className="container flex h-16 items-center px-4 sm:px-6 gap-4">
        {/* Left Section */}
        <div className="flex items-center gap-2.5">
            <Link href="/inicio" className="flex items-center gap-2.5">
                <BookOpen className="w-6 h-6 text-primary sm:hidden" />
                <Icons.logo className="w-7 h-7 text-primary hidden sm:block" />
                <span className="text-xl font-bold tracking-tight hidden sm:inline-block">Fluxo de Páginas</span>
            </Link>
        </div>

        {/* Center Section (Desktop only nav, mobile search) */}
        <div className="flex-1 flex justify-center sm:justify-center">
            <div className="w-full max-w-md">
                 <div className="relative sm:hidden">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        type="search"
                        placeholder="Pesquisar..."
                        className="w-full rounded-lg bg-muted/40 border-0 pl-9 h-10 focus-visible:ring-primary focus-visible:ring-2 focus-visible:ring-offset-0"
                    />
                </div>
            </div>
            <div className="hidden sm:flex">
                <MainNav />
            </div>
        </div>
        
        {/* Right Section */}
        <div className="flex items-center justify-end gap-1 sm:gap-2">
            <div className="relative hidden sm:block">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                    type="search"
                    placeholder="Pesquisar..."
                    className="w-full rounded-lg bg-muted/40 border-0 pl-8 md:w-[200px] lg:w-[250px] focus-visible:ring-primary focus-visible:ring-2 focus-visible:ring-offset-0"
                />
            </div>

            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                    <Bell className="h-5 w-5" />
                    <span className="sr-only">Alternar notificações</span>
                </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel className="font-semibold">Notificações</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="p-6 text-sm text-center text-muted-foreground">
                    Nenhuma nova notificação
                </div>
                {/* TODO: List notifications here */}
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href="/notificacoes" className="flex items-center justify-center text-primary hover:text-primary">Ver todas</Link>
                </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                    <Avatar className="h-8 w-8">
                    <AvatarImage src={userAvatar?.imageUrl} data-ai-hint={userAvatar?.imageHint} />
                    <AvatarFallback>U</AvatarFallback>
                    </Avatar>
                </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                    <Link href="/perfil/me"><User className="mr-2 h-4 w-4" />Perfil</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/configuracoes"><Settings className="mr-2 h-4 w-4" />Configurações</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href="/admin"><Shield className="mr-2 h-4 w-4" />Painel Admin</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
                    <LogOut className="mr-2 h-4 w-4" />
                    Sair
                </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
