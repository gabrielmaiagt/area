
"use client";

import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from '@/hooks/use-auth';
import { usePathname } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { setupLogging } from '@/lib/logger';
import { AppShell } from '@/components/layout/app-shell';
import { ThemeProvider } from '@/hooks/use-theme';
import { registerServiceWorker } from '@/lib/firebase-messaging';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();

  useEffect(() => {
    setupLogging();
    // Registra o Service Worker assim que a aplicação carrega.
    registerServiceWorker();
  }, []);

  const isAuthRoute = pathname === '/entrar' || pathname === '/cadastrar' || pathname === '/recuperar';

  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <title>Fluxo de Páginas</title>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <AuthProvider>
          <ThemeProvider>
            <Suspense>
              {isAuthRoute ? (
                <div className="min-h-screen flex items-center justify-center p-4 bg-muted/20">
                    {children}
                </div>
              ) : (
                  <AppShell>{children}</AppShell>
              )}
            </Suspense>
            <Toaster />
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
