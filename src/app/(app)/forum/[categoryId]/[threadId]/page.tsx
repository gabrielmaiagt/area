
"use client"

import { use, useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, doc, getDoc, getDocs, query, orderBy, addDoc, serverTimestamp, runTransaction, where } from "firebase/firestore";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Send, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator, BreadcrumbPage } from "@/components/ui/breadcrumb";

// TODO: Replace with actual authenticated user ID
const currentUserId = "12345-placeholder"; 

type Thread = {
    id: string;
    title: string;
    content: string;
    author: {
        uid: string;
        name: string;
        avatarId: string;
        avatarUrl?: string;
    };
    createdAt: any;
    categoryId: string;
};

type Post = {
    id: string;
    content: string;
    author: {
        uid: string;
        name: string;
        avatarId: string;
        avatarUrl?: string;
    };
    createdAt: any;
};

type Category = {
    id: string;
    name: string;
};

type UserData = {
    name: string;
    avatarId: string;
    avatarUrl?: string;
};

function PostCard({ post }: { post: Post }) {
    const authorAvatar = post.author.avatarUrl ? { imageUrl: post.author.avatarUrl } : PlaceHolderImages.find(img => img.id === post.author.avatarId);
    const formattedDate = post.createdAt?.toDate ? formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : 'data indisponível';

    return (
        <Card className="overflow-hidden">
            <CardHeader className="flex flex-row items-center gap-4 bg-muted/50 p-4 border-b">
                <Avatar>
                    <AvatarImage src={authorAvatar?.imageUrl} />
                    <AvatarFallback>{post.author.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                    <Link href={`/perfil/${post.author.uid}`} className="font-semibold hover:underline">{post.author.name}</Link>
                    <p className="text-sm text-muted-foreground">{formattedDate}</p>
                </div>
            </CardHeader>
            <CardContent className="p-4 whitespace-pre-wrap">
                {post.content}
            </CardContent>
        </Card>
    );
}

function ReplyComposer({ threadId, categoryId, onReplyAdded }: { threadId: string, categoryId: string, onReplyAdded: () => void }) {
    const [content, setContent] = useState("");
    const [isPosting, setIsPosting] = useState(false);
    const [userData, setUserData] = useState<UserData | null>(null);
    const { toast } = useToast();

     useEffect(() => {
        const fetchUserData = async () => {
            if (!currentUserId) return;
            const userRef = doc(db, "users", currentUserId);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
                const data = userSnap.data();
                setUserData({
                    name: data.name || "Usuário",
                    avatarId: data.avatarId || "user-avatar-40",
                    avatarUrl: data.avatarUrl,
                });
            }
        };
        fetchUserData();
    }, []);

    const handleReply = async () => {
        if (!content.trim() || !userData) {
            toast({ variant: "destructive", title: "A resposta não pode estar vazia." });
            return;
        }

        setIsPosting(true);
        try {
            const threadRef = doc(db, "forum_threads", threadId);
            const postsCollection = collection(db, "forum_posts");

            await runTransaction(db, async (transaction) => {
                const threadDoc = await transaction.get(threadRef);
                if (!threadDoc.exists()) {
                    throw "Tópico não encontrado!";
                }

                // Add the new post
                transaction.set(doc(postsCollection), {
                    threadId: threadId,
                    content: content.trim(),
                    author: {
                        uid: currentUserId,
                        name: userData.name,
                        avatarId: userData.avatarId,
                        avatarUrl: userData.avatarUrl || null,
                    },
                    createdAt: serverTimestamp(),
                });

                // Update thread metadata
                const newReplyCount = (threadDoc.data().replyCount || 0) + 1;
                transaction.update(threadRef, { 
                    replyCount: newReplyCount,
                    lastReply: {
                        authorName: userData.name,
                        createdAt: serverTimestamp()
                    }
                });
            });

            setContent("");
            toast({ title: "Resposta enviada!", description: "Sua resposta foi adicionada ao tópico." });
            onReplyAdded();

        } catch (error) {
            console.error("Error adding reply:", error);
            toast({ variant: "destructive", title: "Erro ao responder", description: "Não foi possível adicionar sua resposta." });
        } finally {
            setIsPosting(false);
        }
    };
    
    const userAvatar = userData?.avatarUrl ? { imageUrl: userData.avatarUrl } : PlaceHolderImages.find(img => img.id === (userData?.avatarId || 'user-avatar-40'));

    return (
        <Card className="mt-6">
            <CardContent className="p-4">
                <div className="flex gap-4">
                    <Avatar>
                        <AvatarImage src={userAvatar?.imageUrl} />
                        <AvatarFallback>{userData?.name?.charAt(0) || 'U'}</AvatarFallback>
                    </Avatar>
                    <div className="w-full">
                        <Textarea 
                            placeholder="Escreva sua resposta..." 
                            className="min-h-[100px] bg-transparent" 
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            disabled={isPosting || !userData}
                        />
                        <div className="flex justify-end mt-2">
                           <Button onClick={handleReply} disabled={isPosting || !userData}>
                               {isPosting ? "Enviando..." : <><Send className="mr-2 h-4 w-4"/>Responder</>}
                           </Button>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

export default function ThreadPage({ params }: { params: Promise<{ categoryId: string, threadId: string }> }) {
    const { categoryId, threadId } = use(params);
    const [thread, setThread] = useState<Thread | null>(null);
    const [posts, setPosts] = useState<Post[]>([]);
    const [category, setCategory] = useState<Category | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchData = async () => {
        if (!threadId || !categoryId) return;
        setLoading(true);
        setError(null);
        try {
            // Fetch thread
            const threadRef = doc(db, "forum_threads", threadId);
            const threadSnap = await getDoc(threadRef);
            if (!threadSnap.exists()) {
                setError("Tópico não encontrado.");
                setLoading(false);
                return;
            }
            const threadData = { id: threadSnap.id, ...threadSnap.data() } as Thread;
            setThread(threadData);

             // Fetch category
            const categoryRef = doc(db, "forum_categories", categoryId);
            const categorySnap = await getDoc(categoryRef);
            if(categorySnap.exists()) {
                setCategory({ id: categorySnap.id, ...categorySnap.data() } as Category);
            }

            // Fetch posts (original thread content is not in this collection)
            const postsCollection = collection(db, "forum_posts");
            const q = query(postsCollection, where("threadId", "==", threadId), orderBy("createdAt", "asc"));
            const postsSnapshot = await getDocs(q);
            const postsList = postsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
            
            // Prepend the original thread content as the first post
            const mainPost: Post = { 
                id: threadData.id, 
                author: threadData.author, 
                content: threadData.content, 
                createdAt: threadData.createdAt 
            };
            setPosts([mainPost, ...postsList]);

        } catch (err) {
            console.error("Error fetching thread data:", err);
            setError("Ocorreu um erro ao carregar o tópico.");
        } finally {
            setLoading(false);
        }
    };
    
    useEffect(() => {
        fetchData();
    }, [categoryId, threadId]);

    const handleReplyAdded = () => {
        // Refetch only the posts, not the whole thread
        const fetchNewPosts = async () => {
             const postsCollection = collection(db, "forum_posts");
             const q = query(postsCollection, where("threadId", "==", threadId), orderBy("createdAt", "asc"));
             const postsSnapshot = await getDocs(q);
             const postsList = postsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
             if(thread) {
                 const mainPost: Post = { 
                    id: thread.id, 
                    author: thread.author, 
                    content: thread.content, 
                    createdAt: thread.createdAt 
                };
                setPosts([mainPost, ...postsList]);
             }
        }
        fetchNewPosts();
    };

    if (loading) {
        return (
            <div className="max-w-4xl mx-auto space-y-6">
                <Skeleton className="h-6 w-1/2" />
                <Skeleton className="h-9 w-3/4" />
                <Card>
                    <CardHeader className="flex flex-row items-center gap-4 bg-muted/50 p-4 border-b">
                        <Skeleton className="h-12 w-12 rounded-full" />
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-3 w-16" />
                        </div>
                    </CardHeader>
                    <CardContent className="p-4 space-y-3">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-5/6" />
                    </CardContent>
                </Card>
                <Skeleton className="h-20 w-full" />
            </div>
        );
    }
    
    if (error) {
        return <div className="text-center py-16 text-destructive">{error}</div>;
    }

    if (!thread || !categoryId) return null;
    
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
                    {category ? (
                        <BreadcrumbLink asChild>
                            <Link href={`/forum/${categoryId}`}>{category.name}</Link>
                        </BreadcrumbLink>
                    ) : (
                        <Skeleton className="h-4 w-24" />
                    )}
                </BreadcrumbItem>
                 <BreadcrumbSeparator />
                 <BreadcrumbItem>
                    <BreadcrumbPage>{thread.title}</BreadcrumbPage>
                </BreadcrumbItem>
            </BreadcrumbList>
        </Breadcrumb>
    );

    return (
        <div className="max-w-4xl mx-auto">
            {breadcrumb}
            <h1 className="text-3xl font-bold mb-2">{thread.title}</h1>
            <div className="flex items-center gap-2 text-muted-foreground text-sm mb-6">
                 <MessageSquare className="h-4 w-4" />
                <span>{posts.length - 1} respostas</span>
            </div>

            <div className="space-y-6">
                {posts.map(post => (
                    <PostCard key={post.id} post={post} />
                ))}

                <ReplyComposer threadId={thread.id} categoryId={categoryId} onReplyAdded={handleReplyAdded} />
            </div>
        </div>
    );
}

    