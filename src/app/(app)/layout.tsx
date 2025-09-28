
"use client";

import { AppShell } from '@/components/layout/app-shell';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  
  // We can't use AppShell for admin routes, because it has its own layout.
  if (pathname.startsWith('/admin')) {
    return <>{children}</>;
  }

  return <Suspense><AppShell>{children}</AppShell></Suspense>;
}
