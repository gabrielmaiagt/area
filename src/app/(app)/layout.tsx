
import { AppShell } from '@/components/layout/app-shell';

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // We can't use AppShell for admin routes, because it has its own layout.
  // So we render children directly.
  const isAdminRoute = (children as any)?.props?.childProp?.segment === 'admin';
  if (isAdminRoute) {
    return <>{children}</>;
  }

  return <AppShell>{children}</AppShell>;
}
