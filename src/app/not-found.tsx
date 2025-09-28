
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background text-foreground p-4">
      <div className="text-center space-y-3">
        <h1 className="text-2xl font-bold">Esta página não está disponível.</h1>
        <p className="text-muted-foreground">
          O link em que você clicou pode não estar funcionando, ou a página pode ter sido removida.{' '}
          <Link href="/" className="text-primary hover:underline">
            Voltar para a página inicial.
          </Link>
        </p>
      </div>
    </div>
  );
}
