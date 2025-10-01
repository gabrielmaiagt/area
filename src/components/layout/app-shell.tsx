
"use client";

import { Header } from "@/components/layout/header";
import { MainNav } from "@/components/layout/main-nav";
import { usePathname } from "next/navigation";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHomePage = pathname === '/inicio';
  
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <div className="flex-1">
          <main className="container max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 mt-16 pb-20 sm:pb-8">
            {children}
          </main>
      </div>
      {/* Mobile nav bar at the bottom */}
      <div className="sm:hidden">
        <MainNav />
      </div>
    </div>
  );
}
