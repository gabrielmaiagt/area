
"use client"

import { useState, useEffect } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { UserPlus, MessageCircle, User } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

type UserProfile = {
    id: string;
    name: string;
    bio: string;
    avatarId: string;
};

function ProfileSkeleton() {
    return (
        <div className="max-w-5xl mx-auto">
            <Skeleton className="w-full h-40 md:h-64 rounded-2xl" />
            <Card className="rounded-2xl -mt-16 sm:-mt-20 mx-4 sm:mx-8">
                <CardContent className="p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start">
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                             <div className="relative -mt-16 sm:-mt-20 shrink-0">
                                <Skeleton className="h-24 w-24 sm:h-32 sm:w-32 rounded-full border-4 border-background" />
                             </div>
                             <div className="mt-2 sm:mt-0 text-center sm:text-left space-y-2">
                                <Skeleton className="h-8 w-48" />
                                <Skeleton className="h-5 w-64" />
                            </div>
                        </div>
                    </div>
                     <div className="mt-6 flex justify-center sm:justify-start gap-6 text-center">
                        <div className="space-y-1">
                            <Skeleton className="h-6 w-12" />
                            <Skeleton className="h-4 w-16" />
                        </div>
                         <div className="space-y-1">
                            <Skeleton className="h-6 w-8" />
                            <Skeleton className="h-4 w-12" />
                        </div>
                         <div className="space-y-1">
                            <Skeleton className="h-6 w-6" />
                            <Skeleton className="h-4 w-14" />
                        </div>
                    </div>
                </CardContent>
            </Card>
            <div className="mt-8 px-4 sm:px-8">
                 <Skeleton className="h-6 w-40 mb-4" />
                 <Skeleton className="h-40 w-full rounded-2xl" />
            </div>
        </div>
    )
}


export default function ProfilePage({ params }: { params: { uid: string } }) {
    const uid = params['uid']; // Use bracket notation to avoid linter warning
    const [user, setUser] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // This is a placeholder for the current authenticated user's ID
    const currentUserId = '12345-placeholder';
    const isOwnProfile = uid === currentUserId;

    useEffect(() => {
        if (!uid) return;

        const fetchUser = async () => {
            setLoading(true);
            try {
                const userRef = doc(db, "users", uid);
                const userSnap = await getDoc(userRef);

                if (userSnap.exists()) {
                    const data = userSnap.data();
                    setUser({
                        id: userSnap.id,
                        name: data.name || "Usuário",
                        bio: data.bio || "Sem biografia.",
                        avatarId: data.avatarId || "profile-avatar-large",
                    });
                } else {
                    setError("Usuário não encontrado.");
                }
            } catch (err) {
                console.error("Error fetching user profile:", err);
                setError("Ocorreu um erro ao buscar o perfil.");
            } finally {
                setLoading(false);
            }
        };

        fetchUser();
    }, [uid]);
    
    if (loading) {
        return <ProfileSkeleton />;
    }

    if (error) {
        return (
            <div className="text-center py-16 text-destructive">
                <p>{error}</p>
            </div>
        );
    }

    if (!user) {
        return null;
    }
    
    const profileAvatar = PlaceHolderImages.find(img => img.id === user.avatarId);
    const profileBanner = PlaceHolderImages.find(img => img.id === 'profile-banner');

  return (
    <div className="max-w-5xl mx-auto">
        <div className="w-full h-40 md:h-64 rounded-2xl bg-muted overflow-hidden">
            {profileBanner && (
                <img 
                    src={profileBanner.imageUrl} 
                    alt={profileBanner.description} 
                    className="w-full h-full object-cover" 
                    data-ai-hint={profileBanner.imageHint}
                />
            )}
        </div>
        <Card className="rounded-2xl -mt-16 sm:-mt-20 mx-4 sm:mx-8">
            <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start">
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                        <div className="relative -mt-16 sm:-mt-20 shrink-0">
                            <Avatar className="h-24 w-24 sm:h-32 sm:w-32 border-4 border-background">
                                <AvatarImage src={profileAvatar?.imageUrl} data-ai-hint={profileAvatar?.imageHint} />
                                <AvatarFallback className="text-4xl">
                                    {user.name ? user.name.charAt(0) : <User className="h-12 w-12" />}
                                </AvatarFallback>
                            </Avatar>
                        </div>
                        <div className="mt-2 sm:mt-0 text-center sm:text-left">
                            <h2 className="text-2xl font-bold">{user.name}</h2>
                            <p className="text-muted-foreground">{user.bio}</p>
                        </div>
                    </div>
                    {!isOwnProfile && (
                        <div className="flex gap-2 pt-4 sm:pt-2 justify-center w-full sm:w-auto">
                            <Button variant="outline"><UserPlus className="mr-2 h-4 w-4"/> Seguir</Button>
                            <Button><MessageCircle className="mr-2 h-4 w-4"/> Mensagem</Button>
                        </div>
                    )}
                </div>
                
                <div className="mt-6 flex justify-center sm:justify-start gap-6 text-center">
                    <div>
                        <p className="text-xl font-bold">128</p>
                        <p className="text-sm text-muted-foreground">Postagens</p>
                    </div>
                    <div>
                        <p className="text-xl font-bold">42</p>
                        <p className="text-sm text-muted-foreground">Tópicos</p>
                    </div>
                    <div>
                        <p className="text-xl font-bold">5</p>
                        <p className="text-sm text-muted-foreground">Cursos</p>
                    </div>
                </div>
            </CardContent>
        </Card>
        
        <div className="mt-8 px-4 sm:px-8">
            <h3 className="text-xl font-bold mb-4">Atividade Recente</h3>
            <div className="text-center py-16 text-muted-foreground border-2 border-dashed rounded-2xl">
                <p>Nenhuma atividade recente para mostrar.</p>
                <p className="text-xs mt-1">Postagens e comentários deste usuário aparecerão aqui.</p>
            </div>
        </div>
    </div>
  );
}
