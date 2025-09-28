
"use client"

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { BookOpen, LayoutDashboard, Menu, Shield, Users, Bell } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "Usuários", icon: Users },
  { href: "/admin/courses", label: "Cursos", icon: BookOpen },
  { href: "/admin/notifications", label: "Notificações", icon: Bell },
];

function AdminNavLinks({ isMobile = false }: { isMobile?: boolean }) {
  const pathname = usePathname();
  const linkClass = cn(
    "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary",
    isMobile && "text-lg"
  );
  const activeClass = "bg-muted text-primary";

  return (
     <nav className={cn("grid items-start gap-2 text-sm font-medium", isMobile && "px-4 text-lg")}>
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
    <aside className="w-64 flex-col border-r bg-background hidden md:flex">
       <div className="flex h-16 items-center border-b px-6">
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
     <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:hidden">
        <Sheet>
            <SheetTrigger asChild>
                <Button
                variant="outline"
                size="icon"
                className="shrink-0 md:hidden"
                >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Alternar menu de navegação</span>
                </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col p-0">
                 <div className="flex h-16 items-center border-b px-6">
                    <Link href="/admin" className="flex items-center gap-2 font-semibold">
                        <Shield className="h-6 w-6 text-primary" />
                        <span className="">Painel Admin</span>
                    </Link>
                </div>
                <div className="flex-1 overflow-auto py-4">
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

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen w-full md:grid-cols-[256px_1fr]">
      <AdminSidebar />
      <div className="flex flex-col">
        <MobileAdminHeader />
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
            {children}
        </main>
      </div>
    </div>
  );
}
