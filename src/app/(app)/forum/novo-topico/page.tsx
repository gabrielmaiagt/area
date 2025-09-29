
"use client"

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { db } from "@/lib/firebase";
import { collection, getDocs, orderBy, query, addDoc, serverTimestamp, doc, runTransaction, getDoc } from "firebase/firestore";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator, BreadcrumbPage } from "@/components/ui/breadcrumb";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle } from "lucide-react";

type Category = {
    id: string;
    name: string;
};

type UserData = {
    name: string;
    username: string;
    avatarUrl?: string;
};

export default function NewThreadPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();
    const { currentUserId } = useAuth();

    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");
    const [categories, setCategories] = useState<Category[]>([]);
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [categoriesError, setCategoriesError] = useState<string | null>(null);
    const [isPosting, setIsPosting] = useState(false);
    const [userData, setUserData] = useState<UserData | null>(null);

     useEffect(() => {
        const fetchUserData = async () => {
            if (!currentUserId) return;
            const userRef = doc(db, "users", currentUserId);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
                const data = userSnap.data();
                setUserData({
                    name: data.name || "Usuário",
                    username: data.username || "semusuario",
                    avatarUrl: data.avatarUrl,
                });
            } else {
                 toast({ variant: "destructive", title: "Erro", description: "Dados do usuário não encontrados." });
            }
        };
        fetchUserData();
    }, [currentUserId, toast]);

    useEffect(() => {
        const fetchCategories = async () => {
            if (!currentUserId) {
                setLoadingCategories(false);
                return;
            };

            setLoadingCategories(true);
            setCategoriesError(null);
            try {
                const categoriesCollection = collection(db, "forum_categories");
                const q = query(categoriesCollection, orderBy("name"));
                const querySnapshot = await getDocs(q);
                const categoriesList = querySnapshot.docs.map(doc => ({
                    id: doc.id,
                    name: doc.data().name,
                }));
                setCategories(categoriesList);

                if (categoriesList.length === 0) {
                    setCategoriesError("Nenhuma categoria do fórum foi encontrada. Um administrador precisa criá-las.");
                }

                const categoryFromUrl = searchParams.get("category");
                if (categoryFromUrl && categoriesList.some(c => c.id === categoryFromUrl)) {
                    setSelectedCategory(categoryFromUrl);
                }

            } catch (err: any) {
                console.error("Error fetching categories:", err);
                 if (err.code === 'permission-denied') {
                    setCategoriesError("Você não tem permissão para ler as categorias. Verifique as regras de segurança do Firestore.");
                } else {
                    setCategoriesError("Não foi possível carregar as categorias. Tente novamente mais tarde.");
                }
                toast({ variant: "destructive", title: "Erro", description: "Não foi possível carregar as categorias." });
            } finally {
                setLoadingCategories(false);
            }
        };
        fetchCategories();
    }, [searchParams, toast, currentUserId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !content.trim() || !selectedCategory || !userData || !currentUserId) {
            toast({ variant: "destructive", title: "Campos obrigatórios", description: "Por favor, preencha o título, o conteúdo e selecione uma categoria." });
            return;
        }

        setIsPosting(true);
        try {
            const categoryRef = doc(db, "forum_categories", selectedCategory);
            const newThreadRef = doc(collection(db, "forum_threads"));
            
            await runTransaction(db, async (transaction) => {
                const categoryDoc = await transaction.get(categoryRef);
                if (!categoryDoc.exists()) {
                    throw "Categoria não encontrada!";
                }

                // 1. Create the new thread document
                const now = serverTimestamp();
                const threadData = {
                    title: title.trim(),
                    content: content.trim(),
                    categoryId: selectedCategory,
                    author: {
                        uid: currentUserId,
                        name: userData.name,
                        username: userData.username,
                        avatarUrl: userData.avatarUrl || null,
                    },
                    createdAt: now,
                    replyCount: 0,
                    // Initialize lastReply for sorting purposes
                    lastReply: { 
                       authorName: userData.name,
                       createdAt: now,
                    }
                };
                transaction.set(newThreadRef, threadData);
                
                // 2. Update the category's thread count
                const newThreadCount = (categoryDoc.data().threadCount || 0) + 1;
                transaction.update(categoryRef, { threadCount: newThreadCount });
            });

            toast({ title: "Tópico criado!", description: "Seu tópico foi publicado com sucesso." });
            router.push(`/forum/${selectedCategory}/${newThreadRef.id}`);

        } catch (error) {
            console.error("Error creating thread:", error);
            toast({ variant: "destructive", title: "Erro ao criar tópico", description: "Não foi possível publicar seu tópico. Tente novamente." });
            setIsPosting(false);
        }
    };
    
    const breadcrumb = (
        <Breadcrumb className="mb-4">
            <BreadcrumbList>
                <BreadcrumbItem>
                    <BreadcrumbLink asChild>
                        <Link href="/forum">Fórum</Link>
                    </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                 <BreadcrumbItem>
                    <BreadcrumbPage>Novo Tópico</BreadcrumbPage>
                </BreadcrumbItem>
            </BreadcrumbList>
        </Breadcrumb>
    );

    return (
        <div className="max-w-3xl mx-auto">
            {breadcrumb}
            <Card>
                <CardHeader>
                    <CardTitle>Criar Novo Tópico</CardTitle>
                    <CardDescription>Compartilhe sua dúvida ou conhecimento com a comunidade.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="category">Categoria</Label>
                            {loadingCategories ? (
                                <Skeleton className="h-10 w-full" />
                            ) : categoriesError ? (
                                <Alert variant="destructive">
                                    <AlertTriangle className="h-4 w-4" />
                                    <AlertTitle>Erro ao carregar categorias</AlertTitle>
                                    <AlertDescription>{categoriesError}</AlertDescription>
                                </Alert>
                            ) : (
                                <Select value={selectedCategory} onValueChange={setSelectedCategory} required disabled={isPosting}>
                                    <SelectTrigger id="category">
                                        <SelectValue placeholder="Selecione uma categoria" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {categories.map(category => (
                                            <SelectItem key={category.id} value={category.id}>
                                                {category.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="title">Título do Tópico</Label>
                            <Input
                                id="title"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Ex: Como centralizar uma div?"
                                required
                                maxLength={150}
                                disabled={isPosting}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="content">Conteúdo</Label>
                            <Textarea
                                id="content"
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                placeholder="Descreva seu problema ou sua ideia em detalhes aqui..."
                                required
                                rows={10}
                                disabled={isPosting}
                            />
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" asChild>
                               <Link href={selectedCategory ? `/forum/${selectedCategory}` : '/forum'}>Cancelar</Link>
                            </Button>
                            <Button type="submit" disabled={isPosting || !currentUserId || loadingCategories || !!categoriesError}>
                                {isPosting ? "Publicando..." : "Publicar Tópico"}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}

    