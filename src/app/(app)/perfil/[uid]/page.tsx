import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { UserPlus, MessageCircle } from "lucide-react";

export default function ProfilePage({ params }: { params: { uid: string } }) {
  // TODO: Fetch profile data based on params.uid
  const profileAvatar = PlaceHolderImages.find(img => img.id === 'profile-avatar-large');
  const profileBanner = PlaceHolderImages.find(img => img.id === 'profile-banner');

  // This is a placeholder. In a real app, you'd fetch this from your backend.
  const isOwnProfile = params.uid === 'me' || params.uid === '12345-placeholder';

  return (
    <div className="max-w-5xl mx-auto">
        <div className="w-full h-40 md:h-64 rounded-2xl bg-muted overflow-hidden">
            <img 
                src={profileBanner?.imageUrl} 
                alt={profileBanner?.description} 
                className="w-full h-full object-cover" 
                data-ai-hint={profileBanner?.imageHint}
            />
        </div>
        <Card className="rounded-2xl -mt-16 sm:-mt-20 mx-4 sm:mx-8">
            <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start">
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                        <div className="relative -mt-16 sm:-mt-20 shrink-0">
                            <Avatar className="h-24 w-24 sm:h-32 sm:w-32 border-4 border-background">
                                <AvatarImage src={profileAvatar?.imageUrl} data-ai-hint={profileAvatar?.imageHint} />
                                <AvatarFallback className="text-4xl">JD</AvatarFallback>
                            </Avatar>
                        </div>
                        <div className="mt-2 sm:mt-0 text-center sm:text-left">
                            <h2 className="text-2xl font-bold">Jane Doe</h2>
                            <p className="text-muted-foreground">Desenvolvedora Frontend | Entusiasta de React</p>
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
