

"use client"

import { use, useEffect, useState, useCallback } from "react";
import { db } from "@/lib/firebase";
import { collection, doc, getDoc, getDocs, query, orderBy, addDoc, serverTimestamp, runTransaction, where, updateDoc } from "firebase/firestore";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { PostCard } from "@/components/posts/post-card";
import { useAuth } from "@/hooks/use-auth";

type Post = {
  id: string;
  author: {
    uid: string;
    name: string;
    username: string;
    avatarUrl?: string;
  };
  createdAt: any;
  content: string;
  images?: string[];
  likes: any[];
  commentsCount: number;
  currentUserHasLiked: boolean;
  currentUserHasBookmarked: boolean;
};

type Comment = {
    id: string;
    content: string;
    author: {
        uid: string;
        name: string;
        username: string;
        avatarUrl?: string;
    };
    createdAt: any;
};

type UserData = {
    name: string;
    username: string;
    avatarUrl?: string;
};

function CommentCard({ comment }: { comment: Comment }) {
    const formattedDate = comment.createdAt?.toDate ? formatDistanceToNow(comment.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : 'agora';

    return (
        <div className="flex gap-4">
            <Avatar className="mt-1">
                <AvatarImage src={comment.author.avatarUrl} />
                <AvatarFallback>{comment.author.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
                <div className="bg-muted rounded-xl px-4 py-3">
                    <div className="flex items-center justify-between">
                         <Link href={`/${comment.author.username}`} className="font-semibold hover:underline text-sm">{comment.author.name}</Link>
                         <p className="text-xs text-muted-foreground">{formattedDate}</p>
                    </div>
                    <p className="text-sm text-foreground/90 whitespace-pre-wrap mt-1">{comment.content}</p>
                </div>
            </div>
        </div>
    );
}

function CommentComposer({ postId, onCommentAdded }: { postId: string, onCommentAdded: () => void }) {
    const { currentUserId } = useAuth();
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
                    username: data.username || "semusuario",
                    avatarUrl: data.avatarUrl,
                });
            }
        };
        fetchUserData();
    }, [currentUserId]);

    const handleComment = async () => {
        if (!content.trim() || !userData || !currentUserId) {
            toast({ variant: "destructive", title: "O comentário não pode estar vazio." });
            return;
        }

        setIsPosting(true);
        try {
            const postRef = doc(db, "posts", postId);
            const commentsCollection = collection(db, "post_comments");

            // Fetch the latest user data just before posting
            const userRef = doc(db, "users", currentUserId);
            const userSnap = await getDoc(userRef);
            if (!userSnap.exists()) {
                throw new Error("Usuário não encontrado.");
            }
            const latestUserData = userSnap.data();

            await runTransaction(db, async (transaction) => {
                const postDoc = await transaction.get(postRef);
                if (!postDoc.exists()) {
                    throw "Post não encontrado!";
                }

                transaction.set(doc(commentsCollection), {
                    postId: postId,
                    content: content.trim(),
                    author: {
                        uid: currentUserId,
                        name: latestUserData.name || "Usuário",
                        username: latestUserData.username || "semusuario",
                        avatarUrl: latestUserData.avatarUrl || null,
                    },
                    createdAt: serverTimestamp(),
                });

                const newCommentCount = (postDoc.data().commentsCount || 0) + 1;
                transaction.update(postRef, { commentsCount: newCommentCount });
            });

            setContent("");
            toast({ title: "Comentário enviado!" });
            onCommentAdded();

        } catch (error) {
            console.error("Error adding comment:", error);
            toast({ variant: "destructive", title: "Erro ao comentar", description: "Não foi possível adicionar seu comentário." });
        } finally {
            setIsPosting(false);
        }
    };

    if (!currentUserId) return null;

    return (
        <Card className="mt-6 bg-transparent border-0 shadow-none">
            <CardContent className="p-0">
                <div className="flex gap-4">
                    <Avatar>
                        <AvatarImage src={userData?.avatarUrl} />
                        <AvatarFallback>{userData?.name?.charAt(0) || 'U'}</AvatarFallback>
                    </Avatar>
                    <div className="w-full">
                        <Textarea 
                            placeholder="Escreva um comentário..." 
                            className="min-h-[80px]"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            disabled={isPosting || !userData}
                        />
                        <div className="flex justify-end mt-2">
                           <Button onClick={handleComment} disabled={isPosting || !userData}>
                               {isPosting ? "Enviando..." : <><Send className="mr-2 h-4 w-4"/>Comentar</>}
                           </Button>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

export default function PostPage({ params }: { params: Promise<{ postId: string }> }) {
    const { postId } = use(params);
    const { currentUserId } = useAuth();
    const [post, setPost] = useState<Post | null>(null);
    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        if (!postId) {
            setLoading(false);
            return;
        };
        
        setError(null);
        try {
            // Fetch post
            const postRef = doc(db, "posts", postId);
            const postSnap = await getDoc(postRef);

            if (!postSnap.exists()) {
                setError("Post não encontrado.");
                return;
            }

            const postData = postSnap.data();
            const likes = Array.isArray(postData.likes) ? postData.likes : [];
            let currentUserHasBookmarked = false;
            
            if(currentUserId) {
                const userRef = doc(db, "users", currentUserId);
                const userSnap = await getDoc(userRef);
                if (userSnap.exists()) {
                    currentUserHasBookmarked = (userSnap.data().savedPosts || []).includes(postSnap.id);
                }
            }

            setPost({
                id: postSnap.id,
                ...postData,
                likes: likes,
                commentsCount: postData.commentsCount || 0,
                currentUserHasLiked: currentUserId ? likes.includes(currentUserId) : false,
                currentUserHasBookmarked,
            } as Post);

            // Fetch comments
            const commentsCollection = collection(db, "post_comments");
            const q = query(commentsCollection, where("postId", "==", postId), orderBy("createdAt", "asc"));
            const commentsSnapshot = await getDocs(q);
            const commentsList = commentsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Comment));
            setComments(commentsList);

        } catch (err) {
            console.error("Error fetching post data:", err);
            setError("Ocorreu um erro ao carregar o post.");
        } finally {
            setLoading(false);
        }
    }, [postId, currentUserId]);

    // This callback is passed to the CommentComposer and PostCard to refresh comments/likes
    const refreshData = useCallback(() => {
        fetchData();
    }, [fetchData]);
    
    useEffect(() => {
        setLoading(true);
        fetchData();
    }, [fetchData]);

    if (loading) {
        return (
            <div className="max-w-2xl mx-auto space-y-6">
                <Skeleton className="h-48 w-full" />
                <Skeleton className="h-20 w-full" />
                <div className="space-y-4 pt-6">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                </div>
            </div>
        );
    }
    
    if (error) {
        return <div className="text-center py-16 text-destructive">{error}</div>;
    }

    if (!post) return null;
    
    return (
        <div className="max-w-2xl mx-auto">
            <PostCard post={post} currentUserId={currentUserId} />
            
            <div className="mt-8 space-y-6">
                <h2 className="text-xl font-bold">Comentários ({comments.length})</h2>
                {comments.map(comment => (
                    <CommentCard key={comment.id} comment={comment} />
                ))}

                 {comments.length === 0 && (
                    <div className="text-center py-10 text-muted-foreground border-2 border-dashed rounded-xl">
                        <p>Nenhum comentário ainda.</p>
                        <p className="text-sm">Seja o primeiro a comentar!</p>
                    </div>
                )}

                <CommentComposer postId={post.id} onCommentAdded={refreshData} />
            </div>
        </div>
    );
}
