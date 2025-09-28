

"use client"

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Image as ImageIcon, Send } from "lucide-react";
import NextImage from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import Link from "next/link";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, DocumentData, Timestamp, doc, getDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { PostCard } from "@/components/posts/post-card";
import { PostSkeleton } from "@/components/posts/post-skeleton";

const promoBanner = PlaceHolderImages.find(img => img.id === 'promo-banner');

// TODO: Replace with actual authenticated user ID
const currentUserId = "12345-placeholder"; 

type Post = {
  id: string;
  author: {
    uid: string;
    name: string;
    avatarId: string;
    avatarUrl?: string;
  };
  createdAt: string;
  content: string;
  image?: string | null;
  likes: any[];
  commentsCount: number;
  currentUserHasLiked: boolean;
  currentUserHasBookmarked: boolean;
};

type UserData = {
    name: string;
    avatarId: string;
    avatarUrl?: string;
};

function PostComposer() {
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

    const handlePost = async () => {
        if (!content.trim() || !userData) {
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
                    uid: currentUserId,
                    name: userData.name,
                    avatarId: userData.avatarId,
                    avatarUrl: userData.avatarUrl || null,
                },
                content: content.trim(),
                createdAt: serverTimestamp(),
                likes: [],
                commentsCount: 0,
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

    const userAvatar = userData?.avatarUrl 
        ? { imageUrl: userData.avatarUrl, description: "User Avatar" } 
        : PlaceHolderImages.find(img => img.id === (userData?.avatarId || 'user-avatar-40'));

    return (
        <Card className="mb-8 rounded-2xl bg-card/70 backdrop-blur-xl border-border/20">
            <CardContent className="p-4">
                <div className="flex gap-4">
                    <Avatar>
                        <AvatarImage src={userAvatar?.imageUrl} alt={userAvatar?.description} data-ai-hint={userAvatar?.imageHint} />
                        <AvatarFallback>{userData?.name?.charAt(0) || 'U'}</AvatarFallback>
                    </Avatar>
                    <div className="w-full">
                        <Textarea 
                            placeholder="No que você está pensando?" 
                            className="min-h-[80px] border-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent resize-none p-0" 
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            disabled={isPosting || !userData}
                        />
                        <div className="flex justify-between items-center mt-2 pt-2 border-t">
                           <div className="flex gap-1 text-muted-foreground">
                                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary" disabled>
                                    <ImageIcon className="w-5 h-5"/>
                                </Button>
                           </div>
                           <Button onClick={handlePost} disabled={isPosting || !userData}>
                               {isPosting ? "Postando..." : <><Send className="mr-2 h-4 w-4"/>Postar</>}
                           </Button>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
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

        const postsData: Post[] = querySnapshot.docs.map((doc: DocumentData) => {
            const data = doc.data();
            const likes = Array.isArray(data.likes) ? data.likes : [];
            return {
                id: doc.id,
                author: {
                    uid: data.author.uid || "",
                    name: data.author.name || "Usuário Anônimo",
                    avatarId: data.author.avatarId || "user-avatar-40",
                    avatarUrl: data.author.avatarUrl
                },
                content: data.content,
                createdAt: data.createdAt,
                image: data.image || null,
                likes: likes,
                commentsCount: data.commentsCount || 0,
                currentUserHasLiked: likes.includes(currentUserId),
                currentUserHasBookmarked: userSavedPosts.includes(doc.id),
            } as Post; 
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
                      <PostCard key={post.id} post={post} currentUserId={currentUserId} />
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

    