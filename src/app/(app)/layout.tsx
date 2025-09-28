
"use client";

import { AppShell } from '@/components/layout/app-shell';
import { usePathname } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { setupLogging } from '@/lib/logger';

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  useEffect(() => {
    setupLogging();
  }, []);
  
  // We can't use AppShell for admin routes, because it has its own layout.
  if (pathname.startsWith('/admin')) {
    return <>{children}</>;
  }

  return <Suspense><AppShell>{children}</AppShell></Suspense>;
}
