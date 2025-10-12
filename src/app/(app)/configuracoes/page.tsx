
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
import { doc, getDoc, updateDoc, collection, query, where, getDocs, writeBatch } from "firebase/firestore";
import { db, storage } from "@/lib/firebase";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Bell, AlertTriangle } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { registerFcmSW, requestFcmToken } from "@/lib/fcm";


// Schema for form validation
const profileFormSchema = z.object({
  name: z.string().min(2, "O nome deve ter pelo menos 2 caracteres."),
  bio: z.string().max(160, "A biografia não pode exceder 160 caracteres.").optional(),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

type NotificationPermission = "default" | "granted" | "denied";

export default function SettingsPage() {
  const { toast } = useToast();
  const { currentUserId: userId } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [initialUserData, setInitialUserData] = useState<{name: string, username: string, avatarUrl?: string} | null>(null);
  const [notificationStatus, setNotificationStatus] = useState<NotificationPermission>('default');

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: "",
      bio: "",
    },
  });

  useEffect(() => {
    // Check notification permission status on mount
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotificationStatus(Notification.permission);
    }
  }, []);

  const proceedWithTokenRegistration = async () => {
      if (!userId) return;

      try {
          const registration = await registerFcmSW();
          if (!registration) {
            throw new Error("Falha ao registrar o Service Worker.");
          }
          const token = await requestFcmToken(registration, userId);
          
          if (token) {
              setNotificationStatus('granted');
              toast({ title: "Notificações ativadas!", description: "Você receberá novidades por aqui." });
          } else {
              // This might happen if getToken fails for other reasons after permission is granted
              throw new Error("Não foi possível obter o token de notificação.");
          }
      } catch (error) {
          console.error("Error during token registration:", error);
          // Set status to denied to re-prompt or show blocked message
          setNotificationStatus('denied');
          toast({ variant: "destructive", title: "Ativação falhou", description: (error as Error).message || "Ocorreu um erro inesperado ao tentar registar o seu dispositivo." });
      }
  }

  const handleActivateNotifications = async () => {
    if (!userId || !('Notification' in window)) return;

    if (Notification.permission === 'granted') {
        toast({ title: "As notificações já estão ativas." });
        await proceedWithTokenRegistration(); // Re-register token just in case
        return;
    }

    if (Notification.permission === 'denied') {
        toast({
            variant: 'destructive',
            title: 'Notificações bloqueadas',
            description: 'Você precisa de reativar as permissões nas definições do seu navegador.',
        });
        return;
    }

    try {
        const permission = await Notification.requestPermission();
        
        if (permission === 'granted') {
            // Don't set status here. Let proceedWithTokenRegistration handle it on success.
            await proceedWithTokenRegistration();
        } else {
            setNotificationStatus('denied');
            console.log('Permissão para notificações negada.');
            toast({
                title: 'Permissão negada',
                description: 'Você optou por não receber notificações.',
            });
        }
    } catch (error) {
         console.error("Error requesting notification permission:", error);
         setNotificationStatus('default'); // Reset state
         toast({ variant: "destructive", title: "Erro", description: "Ocorreu um erro inesperado ao pedir permissão." });
    }
  }

  const fetchUserData = async () => {
      if (!userId) return;
      if(!loading) setLoading(true);
      try {
        const userRef = doc(db, "users", userId);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const userData = userSnap.data();
          form.reset({
            name: userData.name || "",
            bio: userData.bio || "",
          });
          
          setInitialUserData({
            name: userData.name || "",
            username: userData.username || "",
            avatarUrl: userData.avatarUrl || undefined
          });

          if (userData.avatarUrl) {
            setAvatarPreview(userData.avatarUrl);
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

  useEffect(() => {
    fetchUserData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);
  
  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !userId) return;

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
      
      // Trigger cascading update of denormalized data
      await updateDenormalizedUserData(userId, { avatarUrl });

      toast({
        title: "Foto de perfil atualizada!",
        description: "Sua nova foto já foi salva e está sendo atualizada em suas postagens.",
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
  };

  const updateDenormalizedUserData = async (uid: string, updatedData: Partial<{ name: string; username: string; avatarUrl: string; }>) => {
      if (!initialUserData) return;

      const newData = {
          name: updatedData.name || initialUserData.name,
          username: updatedData.username || initialUserData.username,
          avatarUrl: updatedData.avatarUrl !== undefined ? updatedData.avatarUrl : initialUserData.avatarUrl,
      };

      const authorPayload = {
          uid: uid,
          ...newData,
      };

      try {
        const batch = writeBatch(db);

        // Update Posts
        const postsQuery = query(collection(db, "posts"), where("author.uid", "==", uid));
        const postsSnapshot = await getDocs(postsQuery);
        postsSnapshot.forEach(doc => {
            batch.update(doc.ref, { author: authorPayload });
        });

        // Update Post Comments
        const commentsQuery = query(collection(db, "post_comments"), where("author.uid", "==", uid));
        const commentsSnapshot = await getDocs(commentsQuery);
        commentsSnapshot.forEach(doc => {
            batch.update(doc.ref, { author: authorPayload });
        });

        // Update Forum Threads
        const threadsQuery = query(collection(db, "forum_threads"), where("author.uid", "==", uid));
        const threadsSnapshot = await getDocs(threadsQuery);
        threadsSnapshot.forEach(doc => {
            batch.update(doc.ref, { author: authorPayload });
        });

         // Update Forum Posts (replies)
        const forumPostsQuery = query(collection(db, "forum_posts"), where("author.uid", "==", uid));
        const forumPostsSnapshot = await getDocs(forumPostsQuery);
        forumPostsSnapshot.forEach(doc => {
            batch.update(doc.ref, { author: authorPayload });
        });

        await batch.commit();

        console.log("Denormalized user data updated successfully across all content.");

      } catch (error) {
        console.error("Error updating denormalized user data:", error);
        // We don't show a toast here to not overwhelm the user if this silent operation fails.
        // It should be logged for developers.
      }
  }


  const onSubmit: SubmitHandler<ProfileFormValues> = async (data) => {
    if (!userId) return;
    setIsSaving(true);
    try {
      const userRef = doc(db, "users", userId);
      const updatePayload = {
        name: data.name,
        bio: data.bio,
      };
      await updateDoc(userRef, updatePayload);

      // Trigger update for denormalized data if name changed
      if (initialUserData && data.name !== initialUserData.name) {
          await updateDenormalizedUserData(userId, { name: data.name });
      }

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
            <CardContent className="space-y-6 pt-6">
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

       <Card>
          <CardHeader>
            <CardTitle>Notificações</CardTitle>
            <CardDescription>Gerencie como você recebe notificações da plataforma.</CardDescription>
          </CardHeader>
          <CardContent>
             {notificationStatus === 'granted' && (
              <Alert variant="default" className="border-green-500/50 bg-green-500/10 text-green-700 dark:text-green-300">
                <Bell className="h-4 w-4 !text-green-600 dark:!text-green-400" />
                <AlertDescription>
                  As notificações push estão ativas para este dispositivo.
                </AlertDescription>
              </Alert>
            )}
             {notificationStatus === 'denied' && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Você bloqueou as notificações. Para reativá-las, você precisa alterar as permissões de notificação nas configurações do seu navegador para este site.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
          <CardFooter className="border-t px-6 py-4">
            {notificationStatus === 'default' && (
               <Button onClick={handleActivateNotifications}>
                <Bell className="mr-2 h-4 w-4"/>
                Ativar Notificações Push
               </Button>
            )}
             {notificationStatus === 'granted' && (
               <Button disabled>
                <Bell className="mr-2 h-4 w-4"/>
                Notificações Ativas
               </Button>
            )}
             {notificationStatus === 'denied' && (
                 <Button onClick={handleActivateNotifications}>
                    <Bell className="mr-2 h-4 w-4" />
                    Tentar Ativar Novamente
                </Button>
            )}
          </CardFooter>
        </Card>
    </div>
  );
}
