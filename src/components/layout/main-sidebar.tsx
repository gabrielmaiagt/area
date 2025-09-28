"use client";

import {
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import { Icons } from "@/components/icons";
import {
  Home,
  MessageSquare,
  BookOpen,
  LifeBuoy,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from 'next/navigation';

const menuItems = [
    { href: '/feed', label: 'Feed', icon: Home, matchExact: false },
    { href: '/forum', label: 'Forum', icon: MessageSquare, matchExact: false },
    { href: '/courses', label: 'Courses', icon: BookOpen, matchExact: false },
];

export function MainSidebar() {
  const pathname = usePathname();

  const isActive = (href: string, matchExact: boolean) => {
    if (matchExact) {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      <SidebarHeader>
        <Link href="/feed" className="flex items-center gap-2.5">
            <Icons.logo className="w-7 h-7 text-primary" />
            <span className="text-xl font-bold tracking-tight">ConnectEd</span>
        </Link>
      </SidebarHeader>
      <SidebarContent className="p-2">
        <SidebarMenu>
          {menuItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                asChild
                isActive={isActive(item.href, item.matchExact)}
                tooltip={{ children: item.label, side: "right", align:"center" }}
              >
                  <Link href={item.href}>
                    <item.icon />
                    <span>{item.label}</span>
                  </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarContent className="mt-auto p-2">
        <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton tooltip={{ children: "Support", side: "right", align:"center" }}>
                    <LifeBuoy />
                    <span>Support</span>
                </SidebarMenuButton>
            </SidebarMenuItem>
        </SidebarMenu>
      </SidebarContent>
    </>
  );
}
