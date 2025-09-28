import { Header } from "@/components/layout/header";
import { MainNav } from "@/components/layout/main-nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <MainNav />
      <main className="flex-1 p-4 sm:p-6 lg:p-8 mt-16 sm:mt-24">
          {children}
      </main>
    </div>
  );
}
