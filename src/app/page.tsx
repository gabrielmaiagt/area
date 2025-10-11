
"use client"

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Image as ImageIcon, Send, X } from "lucide-react";
import NextImage from "next/image";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { db, storage } from "@/lib/firebase";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, DocumentData, Timestamp, doc, getDoc, updateDoc, setDoc } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { PostCard } from "@/components/posts/post-card";
import { PostSkeleton } from "@/components/posts/post-skeleton";
import { useAuth } from "@/hooks/use-auth";
import { Skeleton } from "@/components/ui/skeleton";
import { RankingCard } from "@/components/ranking/ranking-card";
import { SocialsCard } from "@/components/socials/socials-card";


type PromoBanner = {
  imageUrl: string;
  linkUrl: string;
};

type Post = {
  id: string;
  author: {
    uid: string;
    name: string;
    username: string;
    avatarUrl?: string;
  };
  createdAt: string;
  content: string;
  images?: string[];
  likes: any[];
  commentsCount: number;
  currentUserHasLiked: boolean;
  currentUserHasBookmarked: boolean;
};

type UserData = {
    name: string;
    username: string;
    avatarUrl?: string;
    role: "Admin" | "Usuário" | "Moderador";
};

function PostComposer() {
    const { currentUserId } = useAuth();
    const [content, setContent] = useState("");
    const [images, setImages] = useState<File[]>([]);
    const [imagePreviews, setImagePreviews] = useState<string[]>([]);
    const [isPosting, setIsPosting] = useState(false);
    const [userData, setUserData] = useState<Omit<UserData, 'role'> | null>(null);
    const { toast } = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);
    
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

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const filesArray = Array.from(e.target.files);
            setImages(prev => [...prev, ...filesArray]);

            const newPreviews = filesArray.map(file => URL.createObjectURL(file));
            setImagePreviews(prev => [...prev, ...newPreviews]);
        }
    };

    const removeImage = (index: number) => {
        setImages(prev => prev.filter((_, i) => i !== index));
        setImagePreviews(prev => prev.filter((_, i) => i !== index));
    };

    const handlePost = async () => {
        if (!content.trim() && images.length === 0) {
            toast({
                variant: "destructive",
                title: "O post não pode estar vazio.",
                description: "Adicione um texto ou uma imagem.",
            });
            return;
        }
        if (!userData || !currentUserId) {
             toast({ variant: "destructive", title: "Erro de autenticação" });
             return;
        }
        
        setIsPosting(true);
        try {
            // 1. Add post document without images first to get an ID
            const postDocRef = await addDoc(collection(db, "posts"), {
                author: {
                    uid: currentUserId,
                    name: userData.name,
                    username: userData.username,
                    avatarUrl: userData.avatarUrl || null,
                },
                content: content.trim(),
                createdAt: serverTimestamp(),
                likes: [],
                commentsCount: 0,
                images: [], // Initialize with empty array
            });
            
            const postId = postDocRef.id;
            let imageUrls: string[] = [];

            // 2. Upload images if they exist, using the new post ID
            if (images.length > 0) {
                const uploadPromises = images.map(async (imageFile) => {
                    const imageRef = storageRef(storage, `posts/${postId}/${imageFile.name}`);
                    await uploadBytes(imageRef, imageFile);
                    return getDownloadURL(imageRef);
                });
                imageUrls = await Promise.all(uploadPromises);
            }

            // 3. Update the post document with the image URLs
            if (imageUrls.length > 0) {
                await updateDoc(postDocRef, {
                    images: imageUrls,
                });
            }

            setContent("");
            setImages([]);
            setImagePreviews([]);
            toast({
                title: "Postado!",
                description: "Sua publicação está no feed.",
            });
        } catch (error) {
            console.error("Error creating post:", { error, source: "PostUpload" });
            toast({
                variant: "destructive",
                title: "Erro ao postar",
                description: "Não foi possível criar sua publicação. Verifique as regras de segurança do Firebase Storage.",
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
                        <AvatarImage src={userData?.avatarUrl} alt={userData?.name} />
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

                        {imagePreviews.length > 0 && (
                            <div className="mt-4 grid grid-cols-3 gap-2">
                                {imagePreviews.map((preview, index) => (
                                    <div key={index} className="relative aspect-square">
                                        <NextImage
                                            src={preview}
                                            alt={`Preview ${index + 1}`}
                                            fill
                                            className="object-cover rounded-md"
                                        />
                                        <Button
                                            size="icon"
                                            variant="destructive"
                                            className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                                            onClick={() => removeImage(index)}
                                            disabled={isPosting}
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="flex justify-between items-center mt-2 pt-2 border-t">
                           <div className="flex gap-1 text-muted-foreground">
                                <input 
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    ref={fileInputRef}
                                    onChange={handleImageChange}
                                    className="hidden"
                                />
                                <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="text-muted-foreground hover:text-primary" 
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isPosting}
                                >
                                    <ImageIcon className="w-5 h-5"/>
                                </Button>
                           </div>
                           <Button onClick={handlePost} disabled={isPosting || !userData} className="rounded-full">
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
  const { currentUserId } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserData, setCurrentUserData] = useState<UserData | null>(null);
  const [promoBanner, setPromoBanner] = useState<PromoBanner | null>(null);
  const [loadingBanner, setLoadingBanner] = useState(true);

  useEffect(() => {
    const fetchBanner = async () => {
      setLoadingBanner(true);
      try {
        const bannerRef = doc(db, "settings", "promoBanner");
        const docSnap = await getDoc(bannerRef);
        if (docSnap.exists()) {
          setPromoBanner(docSnap.data() as PromoBanner);
        }
      } catch (error) {
        console.error("Failed to fetch promo banner:", error);
      } finally {
        setLoadingBanner(false);
      }
    };
    fetchBanner();
  }, []);
  
  useEffect(() => {
    if (currentUserId) {
        const userRef = doc(db, "users", currentUserId);
        const unsubscribeUser = onSnapshot(userRef, (doc) => {
            if (doc.exists()) {
                setCurrentUserData(doc.data() as UserData);
            } else {
                setCurrentUserData(null);
            }
        });
        return () => unsubscribeUser();
    } else {
        setCurrentUserData(null);
    }
  }, [currentUserId]);

  useEffect(() => {
    const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
    
    const unsubscribe = onSnapshot(q, async (querySnapshot) => {
        let userLikedPosts: string[] = [];
        let userSavedPosts: string[] = [];

        if (currentUserId) {
            // Use the state for user data if available, otherwise fetch
            if (currentUserData) {
                 const userRef = doc(db, "users", currentUserId);
                 const userSnap = await getDoc(userRef);
                 if (userSnap.exists()) {
                    userLikedPosts = userSnap.data().likedPosts || [];
                    userSavedPosts = userSnap.data().savedPosts || [];
                 }
            }
        }

        const postsData: Post[] = querySnapshot.docs
        .filter(doc => doc.data().author && doc.data().author.username) // Ensure author and username exist
        .map((doc: DocumentData) => {
            const data = doc.data();
            const likes = Array.isArray(data.likes) ? data.likes : [];
            return {
                id: doc.id,
                author: {
                    uid: data.author.uid || "",
                    name: data.author.name || "Usuário Anônimo",
                    username: data.author.username || "semusuario",
                    avatarUrl: data.author.avatarUrl
                },
                content: data.content,
                createdAt: data.createdAt,
                images: data.images || [],
                likes: likes,
                commentsCount: data.commentsCount || 0,
                currentUserHasLiked: currentUserId ? likes.includes(currentUserId) : false,
                currentUserHasBookmarked: currentUserId ? userSavedPosts.includes(doc.id) : false,
            } as Post; 
        });
        setPosts(postsData);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching posts in real-time: ", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUserId, currentUserData]);

  const handlePostDeleted = (postId: string) => {
    setPosts(prevPosts => prevPosts.filter(p => p.id !== postId));
  }

  const BannerContent = () => (
    <NextImage
        src={promoBanner!.imageUrl}
        alt="Banner promocional"
        width={1920}
        height={512}
        className="w-full h-auto"
        priority
    />
  );

  return (
    <div>
      <div className="-mx-4 sm:-mx-6 lg:-mx-8 -mt-4 sm:-mt-6 lg:-mt-8 mb-6">
        {loadingBanner ? (
          <Skeleton className="w-full aspect-[1920/512]" />
        ) : promoBanner?.imageUrl ? (
          <div className="block w-full shadow-lg hover:shadow-xl transition-shadow duration-300">
             {promoBanner.linkUrl ? (
                  <Link href={promoBanner.linkUrl}>
                      <BannerContent />
                  </Link>
              ) : (
                  <BannerContent />
              )}
          </div>
        ) : null}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr,320px] gap-8 items-start">
        <div className="max-w-2xl mx-auto w-full">
            <PostComposer />
            <div>
                {loading ? (
                    <>
                      <PostSkeleton />
                      <PostSkeleton />
                    </>
                ) : posts.length > 0 ? (
                    posts.map((post) => (
                        <PostCard 
                          key={post.id} 
                          post={post} 
                          currentUserId={currentUserId}
                          currentUserRole={currentUserData?.role}
                          onPostDeleted={handlePostDeleted}
                         />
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
        <aside className="hidden lg:block sticky top-20 space-y-6">
          <RankingCard />
          <SocialsCard />
        </aside>
      </div>
    </div>
  );
}
