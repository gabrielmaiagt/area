
"use client"

import React, { useEffect, useState } from "react"
import { motion } from "framer-motion"
import Link from "next/link"
import { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { usePathname } from "next/navigation"

interface NavItem {
  name: string
  url: string
  icon: LucideIcon
}

interface NavBarProps {
  items: NavItem[]
  className?: string
}

export function NavBar({ items, className }: NavBarProps) {
  const pathname = usePathname();
  
  const getActiveTab = () => {
    // Exact match first
    const exactMatch = items.find(item => item.url === pathname);
    if (exactMatch) {
      return exactMatch.name;
    }
    // Then, find the most specific partial match, but avoid matching '/' for everything.
    const activeItem = items
      .filter(item => item.url !== '/' && pathname.startsWith(item.url))
      .sort((a, b) => b.url.length - a.url.length)[0];
      
    // If no specific match, and we are on the root, default to the first item (usually 'Início')
    if (!activeItem && pathname === '/') {
        return items[0].name;
    }

    return activeItem ? activeItem.name : (items.find(item => item.url === '/')?.name || null);
  };
  
  const [activeTab, setActiveTab] = useState(getActiveTab());

  useEffect(() => {
    setActiveTab(getActiveTab());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <nav
      className={cn(
        // Mobile: bottom bar. Desktop: centered in parent.
        "fixed bottom-0 left-0 right-0 z-50 flex justify-center p-2 sm:static sm:p-0 sm:z-auto sm:left-auto sm:right-auto sm:bottom-auto",
        className,
      )}
    >
      <div className="flex items-center gap-2 bg-background/5 border border-border backdrop-blur-lg p-1.5 rounded-full shadow-lg">
          {items.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.name

          return (
              <Link
              key={item.name}
              href={item.url}
              onClick={() => setActiveTab(item.name)}
              className={cn(
                  "relative cursor-pointer text-sm font-semibold px-4 py-2 sm:px-5 sm:py-2 rounded-full transition-colors",
                  "text-foreground/70 hover:text-primary",
                  isActive && "text-primary",
              )}
              >
              <div className="flex items-center gap-2">
                  <Icon size={22} strokeWidth={isActive ? 2.5 : 2} className="sm:size-5" />
                  <span className="hidden md:inline">{item.name}</span>
              </div>
              {isActive && (
                  <motion.div
                  layoutId="lamp"
                  className="absolute inset-0 w-full h-full bg-primary/10 rounded-full -z-10"
                  initial={false}
                  transition={{
                      type: "spring",
                      stiffness: 300,
                      damping: 30,
                  }}
                  >
                  <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-t-full hidden sm:block">
                      <div className="absolute w-12 h-6 bg-primary/20 rounded-full blur-md -top-2 -left-2" />
                      <div className="absolute w-8 h-6 bg-primary/20 rounded-full blur-md -top-1" />
                      <div className="absolute w-4 h-4 bg-primary/20 rounded-full blur-sm top-0 left-2" />
                  </div>
                  {/* Bottom lamp for mobile */}
                  <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-b-full sm:hidden">
                      <div className="absolute w-12 h-6 bg-primary/20 rounded-full blur-md -bottom-2 -left-2" />
                      <div className="absolute w-8 h-6 bg-primary/20 rounded-full blur-md -bottom-1" />
                      <div className="absolute w-4 h-4 bg-primary/20 rounded-full blur-sm bottom-0 left-2" />
                  </div>
                  </motion.div>
              )}
              </Link>
          )
          })}
      </div>
    </nav>
  )
}
