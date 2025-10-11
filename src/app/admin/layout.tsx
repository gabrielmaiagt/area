

"use client"

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { BookOpen, LayoutDashboard, Menu, Shield, Users, Bell, LayoutList, FileText, Image as ImageIcon, Mail, History } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "Usuários", icon: Users },
  { href: "/admin/courses", label: "Cursos", icon: BookOpen },
  { href: "/admin/forum-categories", label: "Categorias do Fórum", icon: LayoutList },
  { href: "/admin/banner", label: "Banner", icon: ImageIcon },
  { href: "/admin/notifications", label: "Notificações", icon: Bell },
  { href: "/admin/send-email", label: "Enviar Email", icon: Mail },
  { href: "/admin/email-history", label: "Histórico de Emails", icon: History },
  { href: "/admin/logs", label: "Logs", icon: FileText },
];

function AdminNavLinks({ isMobile = false }: { isMobile?: boolean }) {
  const pathname = usePathname();
  const linkClass = cn(
    "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary",
    isMobile && "text-lg"
  );
  const activeClass = "bg-muted text-primary";

  return (
     <nav className={cn("grid items-start gap-2 text-sm font-medium", isMobile && "px-4")}>
      {navItems.map((item) => {
        const Icon = item.icon;
        // Exact match for dashboard, partial for others
        const isActive = item.href === '/admin' ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(linkClass, isActive && activeClass)}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  )
}


function AdminSidebar() {
  return (
    <aside className="hidden w-full border-r bg-background md:flex md:flex-col p-4">
       <div className="flex h-16 items-center border-b px-2">
         <Link href="/admin" className="flex items-center gap-2 font-semibold">
          <Shield className="h-6 w-6 text-primary" />
          <span className="">Painel Admin</span>
        </Link>
      </div>
      <div className="flex-1 overflow-auto py-4">
        <AdminNavLinks />
      </div>
    </aside>
  );
}

function MobileAdminHeader() {
  return (
     <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 md:hidden">
        <Sheet>
            <SheetTrigger asChild>
                <Button
                variant="outline"
                size="icon"
                className="shrink-0"
                >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Alternar menu de navegação</span>
                </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col p-0">
                 <SheetHeader className="p-4 border-b">
                    <SheetTitle className="sr-only">Menu Principal</SheetTitle>
                 </SheetHeader>
                 <div className="flex h-16 items-center border-b px-6">
                    <Link href="/admin" className="flex items-center gap-2 font-semibold">
                        <Shield className="h-6 w-6 text-primary" />
                        <span className="">Fluxo de Páginas</span>
                    </Link>
                </div>
                <div className="flex-1 overflow-auto p-4">
                  <AdminNavLinks isMobile={true} />
                </div>
            </SheetContent>
        </Sheet>
        <div className="w-full flex-1">
             <h1 className="text-lg font-semibold">Admin</h1>
        </div>
    </header>
  )
}

function AdminLayoutSkeleton() {
    return (
        <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr]">
            <aside className="hidden w-full border-r bg-background md:block">
                <div className="flex h-full max-h-screen flex-col gap-2 p-4">
                     <Skeleton className="h-10 w-full" />
                     <Skeleton className="h-full w-full" />
                </div>
            </aside>
            <div className="flex flex-col">
                <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 md:hidden">
                     <Skeleton className="h-10 w-10" />
                     <Skeleton className="h-6 w-24" />
                </header>
                <main className="flex flex-1 flex-col p-4 sm:p-6">
                    <Skeleton className="h-full w-full" />
                </main>
            </div>
        </div>
    )
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { toast } = useToast();
  const { currentUserId, loading: authLoading } = useAuth();
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    // Wait for auth to finish loading before checking role
    if (authLoading) {
      return;
    }

    const checkAdminRole = async () => {
        if (!currentUserId) {
            // No user logged in, redirect to login
            router.push('/entrar');
            return;
        }

        try {
            const userRef = doc(db, "users", currentUserId);
            const userSnap = await getDoc(userRef);
            
            const adminEmails = ["gabrielmaiaads1@gmail.com", "lohansantosborges@gmail.com"];

            if (userSnap.exists() && adminEmails.includes(userSnap.data().email)) {
                setIsAuthorized(true);
            } else {
                 toast({
                    variant: "destructive",
                    title: "Acesso Negado",
                    description: "Você não tem permissão para acessar o painel de administração.",
                });
                router.push('/');
            }
        } catch (error) {
            console.error("Error checking admin role:", error);
            toast({
                variant: "destructive",
                title: "Erro de autenticação",
                description: "Não foi possível verificar suas permissões.",
            });
            router.push('/');
        } finally {
            setCheckingAuth(false);
        }
    };
    
    checkAdminRole();
  }, [router, toast, currentUserId, authLoading]);


  if (authLoading || checkingAuth) {
    return <AdminLayoutSkeleton />;
  }
  
  if (!isAuthorized) {
    // This will be briefly visible while the redirect happens.
    // The skeleton handles the initial loading state.
    return null;
  }

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <AdminSidebar />
      <div className="flex flex-col">
        <MobileAdminHeader />
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-8">
            {children}
        </main>
      </div>
    </div>
  );
}
