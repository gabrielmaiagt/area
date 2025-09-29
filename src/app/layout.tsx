

"use client";

import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from '@/hooks/use-auth';
import { AppShell } from '@/components/layout/app-shell';
import { usePathname } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { setupLogging } from '@/lib/logger';

// Metadata cannot be defined in a client component. 
// We can either move it to a server component or keep it static.
// For now, let's keep it here, but ideally it would be in a separate layout file if needed.
// export const metadata: Metadata = {
//   title: 'Fluxo de Pagina',
//   description: 'Uma plataforma de comunidade moderna para aprendizado e conexão.',
// };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();

  useEffect(() => {
    setupLogging();
  }, []);

  const noShellRoutes = ['/entrar', '/cadastrar', '/recuperar'];
  const isAdminRoute = pathname.startsWith('/admin');
  
  // A rota / é gerenciada pelo grupo (app), então o shell deve ser mostrado.
  // Rotas de autenticação como /entrar são gerenciadas por (auth) e não devem mostrar o shell.
  const isAuthRoute = noShellRoutes.some(route => pathname.startsWith(route));

  const showShell = !isAuthRoute && !isAdminRoute;


  return (
    <html lang="pt-BR" className="dark" suppressHydrationWarning>
      <head>
        <title>Fluxo de Pagina</title>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <AuthProvider>
          <Suspense>
            {showShell ? <AppShell>{children}</AppShell> : <>{children}</>}
          </Suspense>
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
