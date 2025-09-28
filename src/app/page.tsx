import { redirect } from 'next/navigation';

export default function Home() {
  // Unauthenticated users are redirected to the login page.
  // Authenticated users will be redirected from /login to /feed after successful login.
  redirect('/entrar');
}
