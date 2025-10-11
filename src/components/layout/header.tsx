
"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuPortal,
  DropdownMenuSubContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Bell, Search, Settings, User, LogOut, Shield, BookOpen, BellRing, MessageSquare, Home, Users, Palette, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { doc, getDoc, onSnapshot, collection, query, orderBy, limit, getDocs, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { CommandItem, SearchModal } from "../ui/search-modal";
import { MainNav } from "@/components/layout/main-nav";
import { useAuth } from "@/hooks/use-auth";
import { Skeleton } from "../ui/skeleton";
import { useTheme } from "@/hooks/use-theme";
import { requestPermissionAndGetToken } from "@/lib/firebase-messaging";
import { useToast } from "@/hooks/use-toast";


type UserData = {
    name: string;
    avatarUrl?: string;
    role: "Admin" | "Usuário" | "Moderador";
    username: string;
};

type Notification = {
    id: string;
    title: string;
    message: string;
    createdAt: any;
    readBy: string[];
}

function HeaderSkeleton() {
    return (
        <header className="fixed top-0 z-40 w-full border-b bg-background/95 backdrop-blur-sm">
            <div className="container flex h-16 items-center justify-between px-4 sm:px-6">
                <Skeleton className="h-8 w-32" />
                <div className="flex items-center gap-2">
                    <Skeleton className="h-10 w-24" />
                    <Skeleton className="h-10 w-24" />
                </div>
            </div>
        </header>
    );
}

export function Header() {
  const router = useRouter();
  const { toast } = useToast();
  const { currentUserId, logout, loading: authLoading } = useAuth();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [hasUnread, setHasUnread] = useState(false);
  const [searchData, setSearchData] = useState<CommandItem[]>([]);
  const [isClient, setIsClient] = useState(false);
  const { themeColor, setThemeColor, themeMode, setThemeMode } = useTheme();

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Effect to request push notification permission
  useEffect(() => {
    if (isClient && currentUserId) {
      // Check if permission has been requested before
      const permissionRequested = localStorage.getItem('pushPermissionRequested');
      if (!permissionRequested) {
        setTimeout(() => {
          toast({
            title: "Receba Notificações!",
            description: "Ative as notificações para se manter atualizado com as novidades da plataforma.",
            action: (
              <Button onClick={() => requestPermissionAndGetToken(currentUserId)}>
                Ativar
              </Button>
            ),
            duration: 15000, // Show for 15 seconds
          });
          localStorage.setItem('pushPermissionRequested', 'true');
        }, 5000); // Wait 5 seconds after login
      }
    }
  }, [isClient, currentUserId, toast]);


  useEffect(() => {
    const fetchUserData = async () => {
        if (!currentUserId) {
            setUserData(null);
            return;
        };
        const userRef = doc(db, "users", currentUserId);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
            const data = userSnap.data();
            setUserData({
                name: data.name || "Usuário",
                avatarUrl: data.avatarUrl,
                role: data.role || "Usuário",
                username: data.username || 'semusuario'
            });
        }
    };
    fetchUserData();
  }, [currentUserId]);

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
      
      const usersData: CommandItem[] = usersSnapshot.docs
        .filter(doc => doc.data().username) // Ensure username exists
        .map(doc => ({
            id: `/${doc.data().username}`,
            title: doc.data().name,
            description: "Navegar para o perfil do usuário",
            category: 'Usuários',
            icon: Users,
        }));

      setSearchData([
          { id: '/', title: 'Início', description: 'Navegar para a página inicial', category: 'Navegação', icon: Home },
          ...coursesData, 
          ...threadsData, 
          ...usersData,
      ]);
    }

    fetchSearchData();
  }, []);

  const handleLogout = () => {
    logout();
    router.push('/entrar');
  };
  
  const profileLink = userData?.username ? `/${userData.username}` : '#';
  
  if (!isClient || authLoading) {
      return <HeaderSkeleton />;
  }

  if (!currentUserId) {
      return (
        <header className="fixed top-0 z-40 w-full border-b bg-background/95 backdrop-blur-sm">
          <div className="container flex h-16 items-center justify-between px-4 sm:px-6">
              <Link href="/" className="flex items-center gap-2.5">
                  { /* eslint-disable-next-line @next/next/no-img-element */ }
                  <img src="https://i.postimg.cc/qRMw2F8T/logo-escura.png" alt="Fluxo de Páginas Logo" className="w-8 h-8" />
                  <span className="text-xl font-bold tracking-tight hidden sm:inline-block">Fluxo de Páginas</span>
              </Link>
               <Button asChild>
                  <Link href="/entrar">Entrar</Link>
                </Button>
          </div>
        </header>
      )
  }

  return (
    <header className="fixed top-0 z-40 w-full border-b bg-background/95 backdrop-blur-sm">
      <div className="container flex h-16 items-center px-4 sm:px-6">
        {/* Wrapper for Desktop Grid */}
        <div className="hidden sm:grid sm:grid-cols-3 sm:items-center sm:w-full sm:gap-4">

          {/* Left Section (Desktop) */}
          <div className="flex items-center gap-2.5 justify-start">
              <Link href="/" className="flex items-center gap-2.5">
                  { /* eslint-disable-next-line @next/next/no-img-element */ }
                  <img src="https://i.postimg.cc/qRMw2F8T/logo-escura.png" alt="Fluxo de Páginas Logo" className="w-8 h-8 hidden sm:block" />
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
                <Button variant="ghost" size="icon" className="rounded-full">
                    <Search className="h-5 w-5" />
                    <span className="sr-only">Pesquisar</span>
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
                      <AvatarImage src={userData?.avatarUrl} />
                      <AvatarFallback>{userData?.name?.charAt(0) || 'U'}</AvatarFallback>
                      </Avatar>
                  </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="font-semibold">{userData?.name}</div>
                    <div className="text-xs text-muted-foreground font-normal">@{userData?.username}</div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                      <Link href={profileLink}><User className="mr-2 h-4 w-4" />Perfil</Link>
                  </DropdownMenuItem>
                   <DropdownMenuSub>
                        <DropdownMenuSubTrigger>
                            <Palette className="mr-2 h-4 w-4" />
                            <span>Aparência</span>
                        </DropdownMenuSubTrigger>
                        <DropdownMenuPortal>
                        <DropdownMenuSubContent>
                           <DropdownMenuLabel>Cor do Tema</DropdownMenuLabel>
                           <DropdownMenuSeparator />
                           <DropdownMenuRadioGroup value={themeColor} onValueChange={setThemeColor}>
                                <DropdownMenuRadioItem value="violet">
                                    Violeta
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="green">
                                    Verde
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="blue">
                                    Azul
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="orange">
                                    Laranja
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="gray">
                                    Cinza
                                </DropdownMenuRadioItem>
                            </DropdownMenuRadioGroup>
                            <DropdownMenuSeparator />
                            <DropdownMenuLabel>Modo de Luz</DropdownMenuLabel>
                           <DropdownMenuSeparator />
                            <DropdownMenuRadioGroup value={themeMode} onValueChange={(value) => setThemeMode(value as any)}>
                                <DropdownMenuRadioItem value="light">
                                    Claro
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="dark">
                                    Escuro
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="system">
                                    Sistema
                                </DropdownMenuRadioItem>
                            </DropdownMenuRadioGroup>
                        </DropdownMenuSubContent>
                        </DropdownMenuPortal>
                    </DropdownMenuSub>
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
                <Link href="/" className="flex items-center">
                     { /* eslint-disable-next-line @next/next/no-img-element */ }
                    <img src="https://i.postimg.cc/qRMw2F8T/logo-escura.png" alt="Fluxo de Páginas Logo" className="h-8 w-8" />
                </Link>
            </div>

            {/* Center Section (Mobile) */}
            <div className="flex-1">
                <SearchModal data={searchData}>
                  <Button variant="outline" className="relative h-10 w-full justify-start rounded-full text-sm text-muted-foreground">
                    <Search className="h-4 w-4 mr-2" />
                    <span>Pesquisar...</span>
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
                      <AvatarImage src={userData?.avatarUrl} />
                      <AvatarFallback>{userData?.name?.charAt(0) || 'U'}</AvatarFallback>
                      </Avatar>
                  </Button>
                  </DropdownMenuTrigger>
                   <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>
                        <div className="font-semibold">{userData?.name}</div>
                        <div className="text-xs text-muted-foreground font-normal">@{userData?.username}</div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                        <Link href={profileLink}><User className="mr-2 h-4 w-4" />Perfil</Link>
                    </DropdownMenuItem>
                    <DropdownMenuSub>
                        <DropdownMenuSubTrigger>
                            <Palette className="mr-2 h-4 w-4" />
                            <span>Aparência</span>
                        </DropdownMenuSubTrigger>
                        <DropdownMenuPortal>
                        <DropdownMenuSubContent>
                           <DropdownMenuLabel>Cor do Tema</DropdownMenuLabel>
                           <DropdownMenuSeparator />
                           <DropdownMenuRadioGroup value={themeColor} onValueChange={setThemeColor}>
                                <DropdownMenuRadioItem value="violet">
                                    Violeta
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="green">
                                    Verde
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="blue">
                                    Azul
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="orange">
                                    Laranja
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="gray">
                                    Cinza
                                </DropdownMenuRadioItem>
                            </DropdownMenuRadioGroup>
                            <DropdownMenuSeparator />
                            <DropdownMenuLabel>Modo de Luz</DropdownMenuLabel>
                           <DropdownMenuSeparator />
                            <DropdownMenuRadioGroup value={themeMode} onValueChange={(value) => setThemeMode(value as any)}>
                                <DropdownMenuRadioItem value="light">
                                    Claro
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="dark">
                                    Escuro
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="system">
                                    Sistema
                                </DropdownMenuRadioItem>
                            </DropdownMenuRadioGroup>
                        </DropdownMenuSubContent>
                        </DropdownMenuPortal>
                    </DropdownMenuSub>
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
