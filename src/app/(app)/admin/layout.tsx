
"use client"

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { BookOpen, LayoutDashboard, Users } from "lucide-react";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "Usuários", icon: Users },
  { href: "/admin/courses", label: "Cursos", icon: BookOpen },
];

function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 flex-col border-r bg-background hidden md:flex">
      <div className="p-6">
        <h2 className="text-lg font-semibold tracking-tight">Gerenciamento</h2>
      </div>
      <nav className="flex flex-col gap-1 px-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary",
                isActive && "bg-muted text-primary"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-4rem-1px)] rounded-lg border">
      <AdminSidebar />
      <div className="flex-1 p-6">
        {children}
      </div>
    </div>
  );
}
