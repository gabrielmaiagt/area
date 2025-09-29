
"use client";

import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from '@/hooks/use-auth';
import { AppShell } from '@/components/layout/app-shell';
import { usePathname } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { setupLogging } from '@/lib/logger';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();

  useEffect(() => {
    setupLogging();
  }, []);

  const isAdminRoute = pathname.startsWith('/admin');
  const isAuthRoute = ['/entrar', '/cadastrar', '/recuperar'].includes(pathname);
  
  let content;

  if (isAdminRoute) {
    // The admin layout is now handled by src/app/(admin)/layout.tsx
    // So we just render the children directly.
    content = children;
  } else if (isAuthRoute) {
    content = <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">{children}</div>;
  } else {
    // Default to main app shell for all other routes
    content = <AppShell>{children}</AppShell>;
  }

  return (
    <html lang="pt-BR" className="dark" suppressHydrationWarning>
      <head>
        <title>ConnectEd</title>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <AuthProvider>
          <Suspense>
            {content}
          </Suspense>
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
