
"use client"

import { use, useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, doc, getDoc, getDocs, query, where, orderBy, updateDoc } from "firebase/firestore";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import Link from "next/link";
import { MessageSquare, PlusCircle } from "lucide-react";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator, BreadcrumbPage } from "@/components/ui/breadcrumb";
import { useToast } from "@/hooks/use-toast";

type Thread = {
    id: string;
    title: string;
    author: {
        uid: string;
        name: string;
        avatarId: string;
        avatarUrl?: string;
    };
    createdAt: any;
    replyCount: number;
    lastReply?: {
        authorName: string;
        createdAt: any;
    };
    categoryId: string;
};

type Category = {
    id: string;
    name: string;
};

function ThreadSkeleton() {
    return (
        <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center gap-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="space-y-2">
                    <Skeleton className="h-5 w-64" />
                    <Skeleton className="h-4 w-48" />
                </div>
            </div>
            <div className="hidden sm:flex flex-col items-end space-y-2">
                 <Skeleton className="h-4 w-16" />
                 <Skeleton className="h-4 w-32" />
            </div>
        </div>
    )
}

export default function ForumCategoryPage({ params }: { params: Promise<{ categoryId: string }> }) {
    const { categoryId } = use(params);
    const [category, setCategory] = useState<Category | null>(null);
    const [threads, setThreads] = useState<Thread[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();

    const fetchThreads = async () => {
        if (!categoryId) return;
        setLoading(true);
        setError(null);
        try {
            // Fetch category details
            const categoryRef = doc(db, "forum_categories", categoryId);
            const categorySnap = await getDoc(categoryRef);

            if (!categorySnap.exists()) {
                setError("Categoria não encontrada.");
                setLoading(false);
                return;
            }
            setCategory({ id: categorySnap.id, name: categorySnap.data().name });

            // Fetch threads in this category, ordered by the most recent reply
            const threadsCollection = collection(db, "forum_threads");
            const q = query(
                threadsCollection, 
                where("categoryId", "==", categoryId),
                orderBy("lastReply.createdAt", "desc")
            );

            const threadsSnapshot = await getDocs(q);
            const threadsList = threadsSnapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    title: data.title,
                    author: data.author,
                    createdAt: data.createdAt,
                    replyCount: data.replyCount || 0,
                    lastReply: data.lastReply,
                    categoryId: data.categoryId,
                } as Thread;
            });
            setThreads(threadsList);

        } catch (err) {
            console.error(`Error fetching category ${categoryId}:`, err);
             if (err instanceof Error && 'code' in err && (err as any).code === 'failed-precondition') {
                 setError("Ocorreu um erro ao ordenar os tópicos. Um índice composto é necessário no Firestore. Por favor, crie-o no console do Firebase para que a ordenação por atividade funcione corretamente.");
                 toast({
                     variant: "destructive",
                     title: "Índice do Banco de Dados Necessário",
                     description: "A ordenação por atividade recente falhou. Carregando tópicos por data de criação.",
                     duration: 10000,
                 });
                 // Attempt to fetch without sorting by lastReply as a fallback
                 await fetchThreadsUnsorted();
            } else {
                setError("Ocorreu um erro ao buscar os tópicos.");
            }
        } finally {
            setLoading(false);
        }
    }
    
    // This is a fallback if the query with orderBy('lastReply.createdAt') fails due to a missing index.
    const fetchThreadsUnsorted = async () => {
        try {
            const threadsCollection = collection(db, "forum_threads");
            const q = query(
                threadsCollection, 
                where("categoryId", "==", categoryId),
                orderBy("createdAt", "desc") // Fallback sort
            );
            const threadsSnapshot = await getDocs(q);
            const threadsList = threadsSnapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    title: data.title,
                    author: data.author,
                    createdAt: data.createdAt,
                    replyCount: data.replyCount || 0,
                    lastReply: data.lastReply,
                    categoryId: data.categoryId,
                } as Thread;
            });
            setThreads(threadsList);
        } catch (fallbackError) {
            console.error("Fallback thread fetch failed:", fallbackError);
            setError("Ocorreu um erro crítico ao buscar os tópicos.");
        }
    }

    useEffect(() => {
        fetchThreads();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [categoryId]);

     if (error && threads.length === 0) {
        return <div className="text-center py-16 text-destructive">{error}</div>;
    }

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
                    {loading ? <Skeleton className="h-4 w-24" /> : <BreadcrumbPage>{category?.name}</BreadcrumbPage>}
                </BreadcrumbItem>
            </BreadcrumbList>
        </Breadcrumb>
    );

    return (
        <div className="max-w-5xl mx-auto">
            {breadcrumb}
             <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-3xl font-bold">{loading ? <Skeleton className="h-8 w-48"/> : category?.name}</h1>
                    <p className="text-muted-foreground mt-2">Veja os tópicos mais recentes nesta categoria.</p>
                </div>
                 <Button asChild>
                   <Link href={`/forum/novo-topico?category=${categoryId}`}>
                     <PlusCircle className="mr-2 h-4 w-4" />
                     Criar Novo Tópico
                   </Link>
                </Button>
            </div>
            
            {error && <p className="mb-4 text-sm text-destructive">{error}</p>}

            <Card>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="divide-y">
                            <ThreadSkeleton />
                            <ThreadSkeleton />
                            <ThreadSkeleton />
                        </div>
                    ) : threads.length > 0 ? (
                        <div className="divide-y">
                            {threads.map(thread => {
                                const authorAvatar = thread.author.avatarUrl 
                                    ? { imageUrl: thread.author.avatarUrl } 
                                    : PlaceHolderImages.find(img => img.id === thread.author.avatarId);
                                const formattedDate = thread.createdAt?.toDate ? formatDistanceToNow(thread.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : 'data indisponível';
                                
                                return (
                                    <div key={thread.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 hover:bg-accent/50 transition-colors">
                                        <div className="flex items-center gap-4">
                                            <Avatar>
                                                <AvatarImage src={authorAvatar?.imageUrl} />
                                                <AvatarFallback>{thread.author.name.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <Link href={`/forum/${thread.categoryId}/${thread.id}`} className="font-semibold text-lg hover:underline">{thread.title}</Link>
                                                <p className="text-sm text-muted-foreground">
                                                    por <Link href={`/perfil/${thread.author.uid}`} className="font-medium text-primary hover:underline">{thread.author.name}</Link>, {formattedDate}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between mt-3 sm:mt-0 sm:justify-normal sm:gap-8 text-sm text-muted-foreground">
                                            <div className="flex items-center gap-2">
                                                <MessageSquare className="h-4 w-4" />
                                                <span>{thread.replyCount} Respostas</span>
                                            </div>
                                             <div className="hidden md:block text-right min-w-[150px]">
                                                {thread.lastReply ? (
                                                    <>
                                                        <p>Última por <span className="font-medium text-primary">{thread.lastReply.authorName}</span></p>
                                                        <p>{thread.lastReply.createdAt?.toDate ? formatDistanceToNow(thread.lastReply.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : ''}</p>
                                                    </>
                                                ) : (
                                                    <p>Nenhuma resposta</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    ) : (
                        <div className="text-center py-16 text-muted-foreground">
                            <p>Nenhum tópico encontrado nesta categoria.</p>
                            <p className="text-sm">Seja o primeiro a criar uma discussão!</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

    