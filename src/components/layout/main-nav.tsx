
"use client"

import { NavBar } from "@/components/ui/tubelight-navbar";
import { BookOpen, Home, Users } from "lucide-react";

export function MainNav() {
  const navItems = [
    { name: "Início", url: "/", icon: Home },
    { name: "Fórum", url: "/forum", icon: Users },
    { name: "Cursos", url: "/cursos", icon: BookOpen },
  ];

  return <NavBar items={navItems} />;
}
