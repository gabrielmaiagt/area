
"use client"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../ui/card";
import { Button } from "../ui/button";
import Link from "next/link";
import { Instagram, Users } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

export function SocialsCard() {
    // Links de placeholder, você pode alterá-los para os seus links reais
    const socialLinks = {
        instagram: "https://instagram.com",
        discord: "https://discord.gg",
        whatsapp: "https://chat.whatsapp.com"
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Siga-nos</CardTitle>
                <CardDescription>Junte-se às nossas comunidades e fique por dentro das novidades.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                <Button asChild variant="outline" className="w-full justify-start gap-3">
                    <Link href={socialLinks.instagram} target="_blank">
                        <Instagram className="h-5 w-5 text-[#E1306C]" />
                        <span>Instagram</span>
                    </Link>
                </Button>
                <Button asChild variant="outline" className="w-full justify-start gap-3">
                    <Link href={socialLinks.discord} target="_blank">
                        <Users className="h-5 w-5 text-[#5865F2]" />
                        <span>Comunidade no Discord</span>
                    </Link>
                </Button>
                 <Button asChild variant="outline" className="w-full justify-start gap-3">
                    <Link href={socialLinks.whatsapp} target="_blank">
                        <FaWhatsapp className="h-5 w-5 text-[#25D366]" />
                        <span>Grupo no WhatsApp</span>
                    </Link>
                </Button>
            </CardContent>
        </Card>
    );
}
