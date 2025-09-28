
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
import { Bell, Search, Settings, User, LogOut, Shield, BookOpen, BellRing, MessageSquare, Home, Users } from "lucide-react";
import Link from "next/link";
import { Input } from "../ui/input";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Icons } from "../icons";
import { MainNav } from "./main-nav";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { doc, getDoc, onSnapshot, collection, query, orderBy, limit, getDocs, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { CommandItem, SearchModal } from "../ui/search-modal";

type UserData = {
    name: string;
    avatarId: string;
    avatarUrl?: string;
    role: "Admin" | "Usuário" | "Moderador";
};

type Notification = {
    id: string;
    title: string;
    message: string;
    createdAt: any;
    readBy: string[];
}

// TODO: Replace with actual authenticated user ID
const currentUserId = "12345-placeholder"; 

export function Header() {
  const router = useRouter();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [hasUnread, setHasUnread] = useState(false);
  const [searchData, setSearchData] = useState<CommandItem[]>([]);


  useEffect(() => {
    const fetchUserData = async () => {
        if (!currentUserId) return;
        const userRef = doc(db, "users", currentUserId);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
            const data = userSnap.data();
            setUserData({
                name: data.name || "Usuário",
                avatarId: data.avatarId || "user-avatar-32",
                avatarUrl: data.avatarUrl,
                role: data.role || "Usuário",
            });
        }
    };
    fetchUserData();
  }, []);

   useEffect(() => {
    if (!currentUserId) return;
    
    const q = query(collection(db, "notifications"), orderBy("createdAt", "desc"), limit(5));
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const notificationsData: Notification[] = [];
        let unreadFound = false;
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            const notification = {
                id: doc.id,
                title: data.title,
                message: data.message,
                createdAt: data.createdAt,
                readBy: data.readBy || [],
            } as Notification;
            
            notificationsData.push(notification);

            if (!notification.readBy.includes(currentUserId)) {
                unreadFound = true;
            }
        });
        setNotifications(notificationsData);
        setHasUnread(unreadFound);
    });

    return () => unsubscribe();
  }, [currentUserId]);

   useEffect(() => {
    const fetchSearchData = async () => {
      const coursesQuery = query(collection(db, "courses"), where("status", "==", "Publicado"));
      const threadsQuery = query(collection(db, "forum_threads"), orderBy("createdAt", "desc"), limit(10));
      const usersQuery = query(collection(db, "users"), limit(10));

      const [coursesSnapshot, threadsSnapshot, usersSnapshot] = await Promise.all([
        getDocs(coursesQuery),
        getDocs(threadsQuery),
        getDocs(usersQuery),
      ]);
      
      const coursesData: CommandItem[] = coursesSnapshot.docs.map(doc => ({
          id: `/curso/${doc.id}`,
          title: doc.data().title,
          description: "Navegar para a página do curso",
          category: 'Cursos',
          icon: BookOpen,
      }));

      const threadsData: CommandItem[] = threadsSnapshot.docs.map(doc => ({
          id: `/forum/${doc.data().categoryId}/${doc.id}`,
          title: doc.data().title,
          description: "Navegar para o tópico no fórum",
          category: 'Fórum',
          icon: MessageSquare,
      }));
      
      const usersData: CommandItem[] = usersSnapshot.docs.map(doc => ({
          id: `/perfil/${doc.id}`,
          title: doc.data().name,
          description: "Navegar para o perfil do usuário",
          category: 'Usuários',
          icon: Users,
      }));

      setSearchData([
          { id: '/inicio', title: 'Início', description: 'Navegar para a página inicial', category: 'Navegação', icon: Home },
          ...coursesData, 
          ...threadsData, 
          ...usersData,
      ]);
    }

    fetchSearchData();
  }, []);


  const userAvatar = userData?.avatarUrl ? { imageUrl: userData.avatarUrl, description: "User Avatar" } : PlaceHolderImages.find(img => img.id === (userData?.avatarId || 'user-avatar-32'));

  const handleLogout = () => {
    // TODO: Implement actual logout logic (e.g., clearing auth tokens)
    router.push('/entrar');
  };
  
  return (
    <header className="fixed top-0 z-40 w-full border-b bg-background/95 backdrop-blur-sm">
      <div className="container flex h-16 items-center px-4 sm:px-6">
        {/* Wrapper for Desktop Grid */}
        <div className="hidden sm:grid sm:grid-cols-3 sm:items-center sm:w-full sm:gap-4">

          {/* Left Section (Desktop) */}
          <div className="flex items-center gap-2.5 justify-start">
              <Link href="/inicio" className="flex items-center gap-2.5">
                  <Icons.logo className="w-8 h-8 hidden sm:block" />
                  <span className="text-xl font-bold tracking-tight hidden sm:inline-block">Fluxo de Páginas</span>
              </Link>
          </div>

          {/* Center Section (Desktop) */}
          <div className="flex justify-center">
              <MainNav />
          </div>
          
          {/* Right Section (Desktop) */}
          <div className="flex items-center justify-end gap-1 sm:gap-2">
             <SearchModal data={searchData}>
                <Button
                  variant="outline"
                  className="relative h-9 w-full justify-start rounded-md text-sm text-muted-foreground sm:pr-12 md:w-40 lg:w-64"
                >
                  <Search className="h-4 w-4 mr-2" />
                  <span className="hidden lg:inline-flex">Pesquisar...</span>
                  <span className="inline-flex lg:hidden">Pesquisar...</span>
                  <kbd className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
                    <span className="text-xs">⌘</span>K
                  </kbd>
                </Button>
              </SearchModal>

              <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full relative">
                      {hasUnread && (
                          <span className="absolute top-1.5 right-1.5 flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                          </span>
                      )}
                      <Bell className="h-5 w-5" />
                      <span className="sr-only">Alternar notificações</span>
                  </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-80">
                  <DropdownMenuLabel className="font-semibold">Notificações</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                   {notifications.length > 0 ? (
                        notifications.map(notification => {
                            const isUnread = !notification.readBy.includes(currentUserId);
                            const formattedDate = notification.createdAt?.toDate ? formatDistanceToNow(notification.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : 'agora';
                            return (
                                <DropdownMenuItem key={notification.id} asChild className={cn("flex items-start gap-3 h-auto whitespace-normal cursor-pointer", isUnread && "bg-primary/5")}>
                                     <Link href="/notificacoes" className="w-full">
                                        <BellRing className="h-4 w-4 mt-1 text-primary"/>
                                        <div className="flex-1">
                                            <p className="font-medium text-sm">{notification.title}</p>
                                            <p className="text-xs text-muted-foreground">{notification.message}</p>
                                            <p className="text-xs text-muted-foreground/80 mt-1">{formattedDate}</p>
                                        </div>
                                     </Link>
                                </DropdownMenuItem>
                            )
                        })
                   ) : (
                    <div className="p-6 text-sm text-center text-muted-foreground">
                        Nenhuma nova notificação
                    </div>
                   )}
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
                      <AvatarImage src={userAvatar?.imageUrl} />
                      <AvatarFallback>{userData?.name?.charAt(0) || 'U'}</AvatarFallback>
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
                  {userData?.role === 'Admin' && (
                    <DropdownMenuItem asChild>
                        <Link href="/admin"><Shield className="mr-2 h-4 w-4" />Painel Admin</Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
                      <LogOut className="mr-2 h-4 w-4" />
                      Sair
                  </DropdownMenuItem>
                  </DropdownMenuContent>
              </DropdownMenu>
          </div>
        </div>

        {/* Mobile Layout */}
        <div className="sm:hidden flex items-center justify-between w-full gap-4">
            {/* Left Section (Mobile) */}
            <div className="flex items-center">
                <Link href="/inicio" className="flex items-center">
                    <BookOpen className="w-6 h-6 text-primary" />
                </Link>
            </div>

            {/* Center Section (Mobile) */}
            <div className="flex-1">
                <SearchModal data={searchData}>
                  <Button variant="outline" className="relative h-10 w-full justify-start rounded-md text-sm text-muted-foreground">
                    <Search className="h-4 w-4 mr-2" />
                    <span>Pesquisar...</span>
                    <kbd className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
                      <span className="text-xs">⌘</span>K
                    </kbd>
                  </Button>
                </SearchModal>
            </div>
            
            {/* Right Section (Mobile) */}
            <div className="flex items-center gap-1">
              <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="rounded-full relative">
                      {hasUnread && (
                          <span className="absolute top-1.5 right-1.5 flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                          </span>
                      )}
                      <Bell className="h-5 w-5" />
                      <span className="sr-only">Alternar notificações</span>
                  </Button>
                  </DropdownMenuTrigger>
                   <DropdownMenuContent align="end" className="w-80">
                    <DropdownMenuLabel className="font-semibold">Notificações</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                     {notifications.length > 0 ? (
                        notifications.map(notification => {
                            const isUnread = !notification.readBy.includes(currentUserId);
                            const formattedDate = notification.createdAt?.toDate ? formatDistanceToNow(notification.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : 'agora';
                            return (
                                <DropdownMenuItem key={notification.id} asChild className={cn("flex items-start gap-3 h-auto whitespace-normal cursor-pointer", isUnread && "bg-primary/5")}>
                                     <Link href="/notificacoes" className="w-full">
                                        <BellRing className="h-4 w-4 mt-1 text-primary"/>
                                        <div className="flex-1">
                                            <p className="font-medium text-sm">{notification.title}</p>
                                            <p className="text-xs text-muted-foreground">{notification.message}</p>
                                            <p className="text-xs text-muted-foreground/80 mt-1">{formattedDate}</p>
                                        </div>
                                     </Link>
                                </DropdownMenuItem>
                            )
                        })
                   ) : (
                    <div className="p-6 text-sm text-center text-muted-foreground">
                        Nenhuma nova notificação
                    </div>
                   )}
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
                      <AvatarImage src={userAvatar?.imageUrl} />
                      <AvatarFallback>{userData?.name?.charAt(0) || 'U'}</AvatarFallback>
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
                    {userData?.role === 'Admin' && (
                        <DropdownMenuItem asChild>
                            <Link href="/admin"><Shield className="mr-2 h-4 w-4" />Painel Admin</Link>
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
                        <LogOut className="mr-2 h-4 w-4" />
                        Sair
                    </DropdownMenuItem>
                  </DropdownMenuContent>
              </DropdownMenu>
            </div>
        </div>
      </div>
    </header>
  );
}
