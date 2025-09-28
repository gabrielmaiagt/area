
"use client"

import { useState, useEffect, useRef } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db, storage } from "@/lib/firebase";
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { User } from "lucide-react";

// Schema for form validation
const profileFormSchema = z.object({
  name: z.string().min(2, "O nome deve ter pelo menos 2 caracteres."),
  bio: z.string().max(160, "A biografia não pode exceder 160 caracteres.").optional(),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

export default function SettingsPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // TODO: Replace with actual authenticated user ID
  const userId = "12345-placeholder"; 

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: "",
      bio: "",
    },
  });

  useEffect(() => {
    const fetchUserData = async () => {
      if (!userId) return;
      setLoading(true);
      try {
        const userRef = doc(db, "users", userId);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const userData = userSnap.data();
          form.reset({
            name: userData.name || "",
            bio: userData.bio || "",
          });
          
          if (userData.avatarUrl) {
            setAvatarPreview(userData.avatarUrl);
          } else {
            const avatarId = userData.avatarId || "profile-avatar-large";
            const avatar = PlaceHolderImages.find(img => img.id === avatarId);
            if (avatar) {
              setAvatarPreview(avatar.imageUrl);
            }
          }
        } else {
           toast({
            variant: "destructive",
            title: "Erro",
            description: "Usuário não encontrado.",
          });
        }
      } catch (error) {
        console.error("Error fetching user data:", error);
        toast({
          variant: "destructive",
          title: "Erro ao carregar dados",
          description: "Não foi possível buscar as informações do seu perfil.",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [userId, form, toast]);
  
  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!userId) return;
      setIsUploading(true);

      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);

      try {
        const filePath = `avatars/${userId}/${file.name}`;
        const fileRef = storageRef(storage, filePath);
        
        const snapshot = await uploadBytes(fileRef, file);
        const avatarUrl = await getDownloadURL(snapshot.ref);

        const userRef = doc(db, "users", userId);
        await updateDoc(userRef, { avatarUrl });

        setAvatarPreview(avatarUrl);
        toast({
          title: "Foto de perfil atualizada!",
          description: "Sua nova foto já foi salva.",
        });

      } catch (error) {
         console.error("Error uploading avatar:", error);
         toast({
            variant: "destructive",
            title: "Erro no Upload",
            description: "Não foi possível salvar sua nova foto. Tente novamente.",
         });
         // Revert preview if upload fails
         fetchUserData(); // Refetch to get the old avatar
      } finally {
        setIsUploading(false);
      }
    }
  };

  const onSubmit: SubmitHandler<ProfileFormValues> = async (data) => {
    setIsSaving(true);
    try {
      const userRef = doc(db, "users", userId);
      await updateDoc(userRef, {
        name: data.name,
        bio: data.bio,
      });
      toast({
        title: "Perfil atualizado!",
        description: "Suas informações foram salvas com sucesso.",
      });
    } catch (error) {
      console.error("Error updating profile:", error);
       toast({
        variant: "destructive",
        title: "Erro ao salvar",
        description: "Não foi possível atualizar seu perfil. Tente novamente.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Function to re-fetch user data to revert avatar preview on error
    const fetchUserData = async () => {
        if (!userId) return;
        try {
            const userRef = doc(db, "users", userId);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
                const userData = userSnap.data();
                 if (userData.avatarUrl) {
                    setAvatarPreview(userData.avatarUrl);
                } else {
                    const avatarId = userData.avatarId || "profile-avatar-large";
                    const avatar = PlaceHolderImages.find(img => img.id === avatarId);
                    if (avatar) setAvatarPreview(avatar.imageUrl);
                }
            }
        } catch (error) {
            console.error("Error refetching user data:", error);
        }
    };


  if (loading) {
      return (
          <div className="max-w-3xl mx-auto">
              <h1 className="text-3xl font-bold">Configurações</h1>
              <p className="text-muted-foreground mt-2">Gerencie sua conta e as configurações do perfil.</p>
              <Skeleton className="w-full h-96 mt-6" />
          </div>
      )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Configurações</h1>
        <p className="text-muted-foreground mt-2">Gerencie sua conta e as configurações do perfil.</p>
      </div>
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <Card>
            <CardHeader>
              <CardTitle>Perfil Público</CardTitle>
              <CardDescription>Esta informação será exibida publicamente.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex items-center gap-6">
                    <Avatar className="h-24 w-24">
                        <AvatarImage src={avatarPreview || undefined} />
                        <AvatarFallback>
                            {isUploading ? <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div> : <User className="h-10 w-10 text-muted-foreground" />}
                        </AvatarFallback>
                    </Avatar>
                    <div className="space-y-2">
                         <input 
                            type="file" 
                            ref={fileInputRef} 
                            onChange={handleAvatarChange}
                            className="hidden" 
                            accept="image/png, image/jpeg"
                            disabled={isUploading}
                        />
                        <Button type="button" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
                            {isUploading ? "Enviando..." : "Alterar Foto"}
                        </Button>
                        <p className="text-xs text-muted-foreground">JPG, PNG. Tamanho máximo de 5MB.</p>
                    </div>
                </div>

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome Completo</FormLabel>
                    <FormControl>
                      <Input placeholder="Seu nome" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="bio"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Biografia</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Conte um pouco sobre você"
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter className="border-t px-6 py-4">
              <Button type="submit" disabled={isSaving || isUploading}>
                {isSaving ? "Salvando..." : "Salvar Alterações"}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </Form>
    </div>
  );
}
