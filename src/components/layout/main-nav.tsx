
"use client"

import { NavBar } from "@/components/ui/tubelight-navbar";
import { BookOpen, Home, MessageSquare } from "lucide-react";

export function MainNav() {
  const navItems = [
    { name: "Início", url: "/inicio", icon: Home },
    { name: "Fórum", url: "/forum", icon: MessageSquare },
    { name: "Cursos", url: "/cursos", icon: BookOpen },
  ];

  return <NavBar items={navItems} />;
}
