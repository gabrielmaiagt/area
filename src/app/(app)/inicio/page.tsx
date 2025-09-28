
"use client"

import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Heart, MessageCircle, Bookmark, Image as ImageIcon, Send } from "lucide-react";
import NextImage from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import Link from "next/link";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, DocumentData, Timestamp, doc, runTransaction, updateDoc, getDoc, arrayUnion, arrayRemove } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const userAvatar = PlaceHolderImages.find(img => img.id === 'user-avatar-40');
const promoBanner = PlaceHolderImages.find(img => img.id === 'promo-banner');

// TODO: Replace with actual authenticated user ID
const currentUserId = "12345-placeholder"; 

type Post = {
  id: string;
  author: {
    name: string;
    avatarId: string;
  };
  createdAt: string;
  content: string;
  image?: string | null;
  likes: number;
  comments: number;
  currentUserHasLiked: boolean;
  currentUserHasBookmarked: boolean;
};

function PostComposer() {
    const [content, setContent] = useState("");
    const [isPosting, setIsPosting] = useState(false);
    const { toast } = useToast();
    
    const handlePost = async () => {
        if (!content.trim()) {
            toast({
                variant: "destructive",
                title: "O post não pode estar vazio.",
            });
            return;
        }
        
        setIsPosting(true);
        try {
            await addDoc(collection(db, "posts"), {
                author: {
                    name: "Jane Doe (Você)", // Placeholder for authenticated user
                    avatarId: "user-avatar-40",
                },
                content: content.trim(),
                createdAt: serverTimestamp(),
                likes: 0,
                comments: 0,
                image: null,
            });
            setContent("");
            toast({
                title: "Postado!",
                description: "Sua publicação está no feed.",
            });
        } catch (error) {
            console.error("Error creating post:", error);
            toast({
                variant: "destructive",
                title: "Erro ao postar",
                description: "Não foi possível criar sua publicação. Tente novamente.",
            });
        } finally {
            setIsPosting(false);
        }
    };

    return (
        <Card className="mb-8 rounded-2xl bg-card/70 backdrop-blur-xl border-border/20">
            <CardContent className="p-4">
                <div className="flex gap-4">
                    <Avatar>
                        <AvatarImage src={userAvatar?.imageUrl} alt={userAvatar?.description} data-ai-hint={userAvatar?.imageHint} />
                        <AvatarFallback>U</AvatarFallback>
                    </Avatar>
                    <div className="w-full">
                        <Textarea 
                            placeholder="No que você está pensando?" 
                            className="min-h-[80px] border-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent resize-none p-0" 
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            disabled={isPosting}
                        />
                        <div className="flex justify-between items-center mt-2 pt-2 border-t">
                           <div className="flex gap-1 text-muted-foreground">
                                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary" disabled>
                                    <ImageIcon className="w-5 h-5"/>
                                </Button>
                           </div>
                           <Button onClick={handlePost} disabled={isPosting}>
                               {isPosting ? "Postando..." : <><Send className="mr-2 h-4 w-4"/>Postar</>}
                           </Button>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function PostCard({ post }: { post: Post }) {
  const [isLiked, setIsLiked] = useState(post.currentUserHasLiked);
  const [isBookmarked, setIsBookmarked] = useState(post.currentUserHasBookmarked);
  const [likeCount, setLikeCount] = useState(post.likes);

  const authorAvatar = PlaceHolderImages.find(img => img.id === post.author.avatarId);
  const postImage = post.image ? PlaceHolderImages.find(img => img.id === post.image) : null;
  
  const handleLikeClick = async () => {
    if (!currentUserId) return;

    const postRef = doc(db, "posts", post.id);
    const userRef = doc(db, "users", currentUserId);
    const newLikedState = !isLiked;

    // Optimistic UI update
    setIsLiked(newLikedState);
    setLikeCount(prev => newLikedState ? prev + 1 : prev - 1);

    try {
      // Update post like count
      await runTransaction(db, async (transaction) => {
        const postDoc = await transaction.get(postRef);
        if (!postDoc.exists()) {
          throw "Document does not exist!";
        }
        const currentLikes = postDoc.data().likes || 0;
        const newLikes = newLikedState ? currentLikes + 1 : Math.max(0, currentLikes - 1);
        transaction.update(postRef, { likes: newLikes });
      });

      // Update user's likedPosts array
      await updateDoc(userRef, {
        likedPosts: newLikedState ? arrayUnion(post.id) : arrayRemove(post.id),
      });

    } catch (error) {
      console.error("Transaction failed: ", error);
      // Revert optimistic update on failure
      setIsLiked(!newLikedState);
      setLikeCount(prev => !newLikedState ? prev + 1 : prev - 1);
    }
  };

  const handleBookmarkClick = async () => {
     if (!currentUserId) return;

    const userRef = doc(db, "users", currentUserId);
    const newBookmarkedState = !isBookmarked;

    // Optimistic UI update
    setIsBookmarked(newBookmarkedState);

    try {
        await updateDoc(userRef, {
            savedPosts: newBookmarkedState ? arrayUnion(post.id) : arrayRemove(post.id),
        });
    } catch (error) {
        console.error("Error updating bookmarks: ", error);
        // Revert optimistic update
        setIsBookmarked(!newBookmarkedState);
    }
  };

  return (
    <Card className="mb-6 rounded-2xl overflow-hidden bg-card/70 backdrop-blur-xl border-border/20">
      <div className="p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarImage src={authorAvatar?.imageUrl} alt={authorAvatar?.description} data-ai-hint={authorAvatar?.imageHint}/>
            <AvatarFallback>{post.author.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-semibold">{post.author.name}</p>
            <p className="text-sm text-muted-foreground">{post.createdAt}</p>
          </div>
        </div>
      </div>
      <div className="px-4 sm:px-5 pb-2">
        <p className="text-foreground/90 whitespace-pre-wrap">{post.content}</p>
      </div>
      {postImage && (
        <div className="px-2 sm:px-4 pt-2 pb-1">
          <NextImage
            src={postImage.imageUrl}
            alt={postImage.description}
            width={600}
            height={400}
            className="rounded-xl object-cover w-full h-auto"
            data-ai-hint={postImage.imageHint}
          />
        </div>
      )}
      <div className="px-2 sm:px-4 py-1 flex justify-between items-center text-muted-foreground">
        <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={handleLikeClick} className={cn("flex items-center gap-2 hover:text-primary", isLiked && "text-primary")}>
                <Heart className={cn("w-5 h-5", isLiked && "fill-current")} /> {likeCount}
            </Button>
            <Button variant="ghost" size="sm" className="flex items-center gap-2 hover:text-primary">
                <MessageCircle className="w-5 h-5"/> {post.comments}
            </Button>
        </div>
        <Button variant="ghost" size="icon" onClick={handleBookmarkClick} className={cn("hover:text-primary", isBookmarked && "text-primary")}>
            <Bookmark className={cn("w-5 h-5", isBookmarked && "fill-current")} />
        </Button>
      </div>
    </Card>
  );
}

function PostSkeleton() {
    return (
        <Card className="mb-6 rounded-2xl overflow-hidden bg-card/70 backdrop-blur-xl border-border/20">
            <div className="p-4 sm:p-5">
                <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                    </div>
                </div>
            </div>
            <div className="px-4 sm:px-5 pb-2 space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
            </div>
            <div className="px-2 sm:px-4 py-3 flex justify-between items-center">
                <div className="flex gap-4">
                    <Skeleton className="h-6 w-12 rounded-md" />
                    <Skeleton className="h-6 w-12 rounded-md" />
                </div>
                <Skeleton className="h-8 w-8 rounded-full" />
            </div>
        </Card>
    )
}


export default function FeedPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
    
    const unsubscribe = onSnapshot(q, async (querySnapshot) => {
        let userLikedPosts: string[] = [];
        let userSavedPosts: string[] = [];

        if (currentUserId) {
            const userRef = doc(db, "users", currentUserId);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
                userLikedPosts = userSnap.data().likedPosts || [];
                userSavedPosts = userSnap.data().savedPosts || [];
            }
        }

        const postsData: Post[] = [];
        querySnapshot.forEach((doc: DocumentData) => {
            const data = doc.data();
            const createdAt = data.createdAt as Timestamp;
            
            let formattedDate = 'agora';
            if (createdAt?.toDate) {
                 formattedDate = formatDistanceToNow(createdAt.toDate(), { addSuffix: true, locale: ptBR });
            }

            postsData.push({
                id: doc.id,
                author: {
                    name: data.author.name || "Usuário Anônimo",
                    avatarId: data.author.avatarId || "user-avatar-40"
                },
                content: data.content,
                createdAt: formattedDate,
                image: data.image || null,
                likes: data.likes || 0,
                comments: data.comments || 0,
                currentUserHasLiked: userLikedPosts.includes(doc.id),
                currentUserHasBookmarked: userSavedPosts.includes(doc.id),
            });
        });
        setPosts(postsData);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching posts in real-time: ", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div>
      {promoBanner && (
        <div className="-mx-4 sm:-mx-6 lg:-mx-8 -mt-4 sm:-mt-6 lg:-mt-8 mb-6">
          <Link href="/cursos" className="block w-full shadow-lg hover:shadow-xl transition-shadow duration-300">
            <NextImage
                src={promoBanner.imageUrl}
                alt={promoBanner.description}
                width={1920}
                height={512}
                className="w-full h-auto"
                data-ai-hint={promoBanner.imageHint}
                priority
            />
          </Link>
        </div>
      )}
      <div className="max-w-2xl mx-auto">
          <PostComposer />
          <div>
              {loading ? (
                  <>
                    <PostSkeleton />
                    <PostSkeleton />
                  </>
              ) : posts.length > 0 ? (
                  posts.map((post) => (
                      <PostCard key={post.id} post={post} />
                  ))
              ) : (
                <Card className="rounded-2xl bg-card/70 backdrop-blur-xl border-border/20">
                    <CardContent className="p-8 text-center text-muted-foreground">
                        <p>Nenhuma publicação ainda.</p>
                        <p className="text-sm">Seja o primeiro a compartilhar algo!</p>
                    </CardContent>
                </Card>
              )}
          </div>
      </div>
    </div>
  );
}
