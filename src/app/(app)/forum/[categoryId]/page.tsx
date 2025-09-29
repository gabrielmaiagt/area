

"use client"

import { use, useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, doc, getDoc, getDocs, query, where, orderBy, updateDoc } from "firebase/firestore";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import Link from "next/link";
import { MessageSquare, PlusCircle, Bookmark } from "lucide-react";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator, BreadcrumbPage } from "@/components/ui/breadcrumb";
import { useToast } from "@/hooks/use-toast";
import NextImage from "next/image";
import { cn } from "@/lib/utils";

type Thread = {
    id: string;
    title: string;
    content: string;
    thumbnailUrl?: string;
    author: {
        uid: string;
        name: string;
        username: string;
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

function ThreadCard({ thread }: { thread: Thread }) {
  const formattedDate = thread.createdAt?.toDate ? formatDistanceToNow(thread.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : '';
  
  return (
    <Card className="rounded-xl overflow-hidden shadow-md transition-all duration-300 ease-in-out hover:shadow-xl hover:-translate-y-1 flex flex-col">
        {thread.thumbnailUrl && (
             <Link href={`/forum/${thread.categoryId}/${thread.id}`} className="block aspect-video relative overflow-hidden">
                <NextImage 
                    src={thread.thumbnailUrl} 
                    alt={`Capa do tópico ${thread.title}`} 
                    fill 
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
            </Link>
        )}
        <CardContent className="p-4 flex flex-col flex-1">
            <div className="flex items-center gap-2 mb-2">
                <Avatar className="h-6 w-6">
                    <AvatarImage src={thread.author.avatarUrl} />
                    <AvatarFallback>{thread.author.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="text-xs text-muted-foreground">
                    <Link href={`/${thread.author.username}`} className="font-medium text-primary hover:underline">{thread.author.name}</Link>
                    <span> · {formattedDate}</span>
                </div>
            </div>
            
            <h3 className="font-bold text-lg leading-tight flex-1">
                <Link href={`/forum/${thread.categoryId}/${thread.id}`} className="hover:underline">{thread.title}</Link>
            </h3>
            
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{thread.content}</p>
            
            <div className="flex justify-between items-center mt-4 pt-3 border-t">
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                        <MessageSquare className="h-4 w-4"/> 
                        {thread.replyCount}
                    </div>
                </div>
                <Link href={`/forum/${thread.categoryId}/${thread.id}`} className="text-sm font-semibold text-primary hover:underline">
                    Ver mais
                </Link>
            </div>
        </CardContent>
    </Card>
  )
}


function ThreadSkeleton() {
    return (
        <Card className="rounded-xl overflow-hidden shadow-md">
            <Skeleton className="w-full aspect-video" />
            <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                    <Skeleton className="h-6 w-6 rounded-full" />
                    <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="h-5 w-3/4 mb-2" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <div className="flex justify-between items-center mt-4 pt-3 border-t">
                    <Skeleton className="h-5 w-12" />
                    <Skeleton className="h-5 w-20" />
                </div>
            </CardContent>
        </Card>
    );
}

export default function ForumCategoryPage({ params }: { params: Promise<{ categoryId: string }> }) {
    const { categoryId } = use(params);
    const [category, setCategory] = useState<Category | null>(null);
    const [threads, setThreads] = useState<Thread[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();

    // This is a fallback if the query with orderBy('lastReply.createdAt') fails due to a missing index.
    const fetchThreadsUnsorted = async () => {
        if(!categoryId) return;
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
                    content: data.content,
                    thumbnailUrl: data.thumbnailUrl,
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
        } finally {
            setLoading(false);
        }
    }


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
                    content: data.content,
                    thumbnailUrl: data.thumbnailUrl,
                    author: data.author,
                    createdAt: data.createdAt,
                    replyCount: data.replyCount || 0,
                    lastReply: data.lastReply,
                    categoryId: data.categoryId,
                } as Thread;
            });
            setThreads(threadsList);
            setLoading(false);

        } catch (err: any) {
            console.error(`Error fetching category ${categoryId}:`, err);
             if (err.code === 'failed-precondition') {
                 toast({
                     variant: "destructive",
                     title: "Índice do Banco de Dados Necessário ou em Construção",
                     description: "Carregando tópicos por data de criação como alternativa.",
                     duration: 10000,
                 });
                 // Attempt to fetch without sorting by lastReply as a fallback
                 await fetchThreadsUnsorted();
            } else {
                setError("Ocorreu um erro ao buscar os tópicos.");
                setLoading(false);
            }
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
        <div className="max-w-7xl mx-auto">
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

             {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    <ThreadSkeleton />
                    <ThreadSkeleton />
                    <ThreadSkeleton />
                    <ThreadSkeleton />
                </div>
            ) : threads.length > 0 ? (
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {threads.map(thread => (
                        <ThreadCard key={thread.id} thread={thread} />
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 text-muted-foreground border-2 border-dashed rounded-2xl">
                    <p>Nenhum tópico encontrado nesta categoria.</p>
                    <p className="text-sm">Seja o primeiro a criar uma discussão!</p>
                </div>
            )}
        </div>
    );
}
