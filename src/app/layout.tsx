
"use client";

import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from '@/hooks/use-auth';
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
            {children}
          </Suspense>
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
