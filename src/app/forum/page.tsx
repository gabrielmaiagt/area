
"use client"

import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { MessageSquare, PlusCircle, Rss } from "lucide-react";
import Link from "next/link";
import { ManageCategoryDialog } from "@/components/forum/manage-category-dialog";
import { useAuth } from "@/hooks/use-auth";

type Category = {
    id: string;
    name: string;
    description: string;
    threadCount: number;
};

function CategorySkeleton() {
    return (
        <Card className="flex items-center p-4 gap-4">
            <Skeleton className="h-12 w-12 rounded-lg" />
            <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
            </div>
            <Skeleton className="h-8 w-24" />
        </Card>
    );
}

export default function ForumPage() {
    const { currentUserId, loading: authLoading } = useAuth();
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    const fetchCategories = async () => {
        // Don't set loading to true on refetch to avoid flickering
        if (categories.length === 0) setLoading(true);
        try {
            const categoriesCollection = collection(db, "forum_categories");
            const q = query(categoriesCollection, orderBy("name"));
            const querySnapshot = await getDocs(q);
            const categoriesList = querySnapshot.docs.map(doc => ({
                id: doc.id,
                name: doc.data().name,
                description: doc.data().description,
                threadCount: doc.data().threadCount || 0,
            }));
            setCategories(categoriesList);
        } catch (err) {
            console.error("Error fetching forum categories:", err);
            setError("Não foi possível carregar as categorias do fórum. Tente novamente mais tarde.");
        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        fetchCategories();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 gap-4">
                <div>
                    <h1 className="text-3xl font-bold">Fórum da Comunidade</h1>
                    <p className="text-muted-foreground mt-2">Navegue por categorias, participe de discussões e compartilhe seu conhecimento.</p>
                </div>
                <div className="flex items-center gap-2 self-end sm:self-center">
                    {isClient && !authLoading && currentUserId && (
                         <ManageCategoryDialog 
                            onSaved={fetchCategories} 
                            isOpen={isAddCategoryOpen} 
                            setIsOpen={setIsAddCategoryOpen}
                         >
                            <Button variant="outline">
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Criar Categoria
                            </Button>
                        </ManageCategoryDialog>
                    )}
                    <Button asChild>
                       <Link href="/forum/novo-topico">
                         <PlusCircle className="mr-2 h-4 w-4" />
                         Criar Tópico
                       </Link>
                    </Button>
                </div>
            </div>

            {error && <p className="text-destructive text-center">{error}</p>}
            
            <div className="space-y-4">
                {loading ? (
                    <>
                        <CategorySkeleton />
                        <CategorySkeleton />
                        <CategorySkeleton />
                    </>
                ) : categories.length > 0 ? (
                    categories.map(category => (
                        <Link href={`/forum/${category.id}`} key={category.id} className="block hover:bg-accent/50 rounded-lg transition-colors">
                            <Card className="flex items-center p-4 gap-4 transition-all duration-300 ease-in-out transform hover:scale-[1.01] hover:shadow-lg border">
                                <div className="p-3 bg-primary/10 rounded-lg">
                                    <MessageSquare className="h-6 w-6 text-primary" />
                                </div>
                                <div className="flex-1">
                                    <h2 className="font-semibold text-lg">{category.name}</h2>
                                    <p className="text-sm text-muted-foreground">{category.description}</p>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground text-sm">
                                    <Rss className="h-4 w-4"/>
                                    <span>{category.threadCount} Tópicos</span>
                                </div>
                            </Card>
                        </Link>
                    ))
                ) : (
                    !error && (
                         <div className="text-center py-16 text-muted-foreground border-2 border-dashed rounded-2xl">
                            <p>Nenhuma categoria encontrada.</p>
                        </div>
                    )
                )}
            </div>
        </div>
    );
}
