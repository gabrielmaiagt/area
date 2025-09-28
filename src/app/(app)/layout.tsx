
import { AppShell } from '@/components/layout/app-shell';
import { headers } from 'next/headers';

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = headers().get('x-next-pathname') || '';
  
  // We can't use AppShell for admin routes, because it has its own layout.
  if (pathname.startsWith('/admin')) {
    return <>{children}</>;
  }

  return <AppShell>{children}</AppShell>;
}
