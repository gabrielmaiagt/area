"use client";

import { Header } from "@/components/layout/header";
import { MainNav } from "@/components/layout/main-nav";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import NextImage from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function AppShell({ children }: { children: React.ReactNode }) {
  const promoBanner = PlaceHolderImages.find(img => img.id === 'promo-banner');
  const pathname = usePathname();
  const isHomePage = pathname === '/inicio';
  
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mt-16 sm:mb-0 mb-20">
          {!isHomePage && promoBanner && (
             <div className="w-full mb-6">
                <Link href="/cursos" className="block w-full h-auto shadow-lg hover:shadow-xl transition-shadow duration-300">
                    <NextImage
                        src={promoBanner.imageUrl}
                        alt={promoBanner.description}
                        width={1920}
                        height={512}
                        className="w-full h-auto max-h-[30vh] object-cover"
                        data-ai-hint={promoBanner.imageHint}
                        priority
                    />
                </Link>
            </div>
          )}
          <div className="container max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
            {children}
          </div>
      </main>
      {/* Mobile nav bar at the bottom */}
      <div className="sm:hidden">
        <MainNav />
      </div>
    </div>
  );
}
