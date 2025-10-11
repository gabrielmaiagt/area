
"use client"

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { db, storage } from "@/lib/firebase";
import { ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import NextImage from "next/image";
import { Skeleton } from "@/components/ui/skeleton";
import { Upload, Image as ImageIcon, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export default function AdminBannerPage() {
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [linkUrl, setLinkUrl] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();

    const bannerRef = doc(db, "settings", "promoBanner");

    useEffect(() => {
        const fetchBannerData = async () => {
            setLoading(true);
            try {
                const docSnap = await getDoc(bannerRef);
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    setImageUrl(data.imageUrl || null);
                    setLinkUrl(data.linkUrl || '');
                }
            } catch (error) {
                console.error("Error fetching banner data:", error);
                toast({ variant: "destructive", title: "Erro ao carregar", description: "Não foi possível buscar os dados do banner." });
            } finally {
                setLoading(false);
            }
        };
        fetchBannerData();
    }, [toast]);

    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImageUrl(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            let finalImageUrl = imageUrl;
            
            if (imageFile) {
                const filePath = `banners/promo-banner/${imageFile.name}`;
                const fileRef = storageRef(storage, filePath);
                await uploadBytes(fileRef, imageFile);
                finalImageUrl = await getDownloadURL(fileRef);
            }

            await setDoc(bannerRef, {
                imageUrl: finalImageUrl,
                linkUrl: linkUrl,
            }, { merge: true });

            setImageUrl(finalImageUrl);
            setImageFile(null); 

            toast({ title: "Banner salvo!", description: "O banner da página inicial foi atualizado com sucesso." });
        } catch (error) {
            console.error("Error saving banner:", error);
            toast({ variant: "destructive", title: "Erro ao salvar", description: "Não foi possível salvar as alterações do banner." });
        } finally {
            setIsSaving(false);
        }
    };
    
    const handleRemoveBanner = async () => {
        setIsSaving(true);
        try {
            // Se existir uma imagem antiga no storage (não local), pode-se deletar.
            // Esta lógica pode ser complexa se o nome do ficheiro não for guardado.
            // Por simplicidade, vamos apenas limpar os campos no Firestore.
            await updateDoc(bannerRef, {
                imageUrl: null,
                linkUrl: ''
            });

            setImageUrl(null);
            setLinkUrl('');
            setImageFile(null);
            if(fileInputRef.current) fileInputRef.current.value = "";
            
            toast({ title: "Banner removido!", description: "O banner foi removido da página inicial." });
        } catch (error) {
            console.error("Error removing banner:", error);
            toast({ variant: "destructive", title: "Erro ao remover", description: "Não foi possível remover o banner." });
        } finally {
            setIsSaving(false);
        }
    }


    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold">Gerir Banner da Página Inicial</h1>
                <p className="text-muted-foreground">Altere a imagem e o link do banner promocional.</p>
            </div>

            <Card className="max-w-4xl">
                <CardHeader>
                    <CardTitle>Configurações do Banner</CardTitle>
                    <CardDescription>Faça o upload de uma nova imagem e defina o URL de destino.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                    <div>
                        <Label>Pré-visualização do Banner</Label>
                        <div className="mt-2 aspect-[1920/512] w-full rounded-lg border-2 border-dashed flex items-center justify-center bg-muted/50 overflow-hidden">
                            {loading ? (
                                <Skeleton className="w-full h-full" />
                            ) : imageUrl ? (
                                <NextImage
                                    src={imageUrl}
                                    alt="Preview do banner"
                                    width={1920}
                                    height={512}
                                    className="w-full h-auto object-contain"
                                />
                            ) : (
                                <div className="text-center text-muted-foreground">
                                    <ImageIcon className="mx-auto h-12 w-12" />
                                    <p>Nenhuma imagem de banner definida</p>
                                </div>
                            )}
                        </div>
                    </div>

                     <div>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleImageChange}
                            className="hidden"
                            accept="image/png, image/jpeg, image/webp"
                            disabled={isSaving}
                        />
                        <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isSaving}>
                            <Upload className="mr-2 h-4 w-4" />
                            {imageFile ? `Alterar Imagem (${imageFile.name})` : "Carregar Nova Imagem"}
                        </Button>
                         <p className="text-xs text-muted-foreground mt-2">Recomendado: 1920x512 pixels.</p>
                    </div>

                    <div>
                        <Label htmlFor="linkUrl">Link de Destino</Label>
                        <Input
                            id="linkUrl"
                            placeholder="Ex: /cursos"
                            value={linkUrl}
                            onChange={(e) => setLinkUrl(e.target.value)}
                            disabled={isSaving}
                        />
                         <p className="text-xs text-muted-foreground mt-2">Quando o utilizador clicar no banner, será redirecionado para este URL.</p>
                    </div>
                </CardContent>
                 <CardFooter className="border-t px-6 py-4 flex justify-between">
                    <Button onClick={handleSave} disabled={isSaving}>
                        {isSaving ? "Salvando..." : "Salvar Alterações"}
                    </Button>

                     <AlertDialog>
                        <AlertDialogTrigger asChild>
                             <Button variant="destructive" disabled={isSaving || (!imageUrl && !linkUrl)}>
                                <Trash2 className="mr-2 h-4 w-4" />
                                Remover Banner
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Remover Banner?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Tem a certeza de que deseja remover o banner? A imagem e o link serão apagados.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={handleRemoveBanner} className="bg-destructive hover:bg-destructive/90">
                                    Sim, Remover
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </CardFooter>
            </Card>
        </div>
    );
}
