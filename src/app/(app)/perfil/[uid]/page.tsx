

"use client"

import { useState, useEffect, use } from "react";
import { doc, getDoc, collection, query, where, getDocs, orderBy, DocumentData } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { UserPlus, MessageCircle, User } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PostCard } from "@/components/posts/post-card";
import { PostSkeleton } from "@/components/posts/post-skeleton";

type UserProfile = {
    id: string;
    name: string;
    bio: string;
    avatarId: string;
    avatarUrl?: string;
    likedPosts: string[];
    savedPosts: string[];
    postCount: number;
};

type Post = {
  id: string;
  author: {
    uid: string;
    name: string;
    avatarId: string;
    avatarUrl?: string;
  };
  createdAt: any;
  content: string;
  image?: string | null;
  likes: string[];
  commentsCount: number;
  currentUserHasLiked: boolean;
  currentUserHasBookmarked: boolean;
};


function ProfileSkeleton() {
    return (
        <div className="max-w-5xl mx-auto">
            <Skeleton className="w-full h-40 md:h-64 rounded-2xl" />
            <Card className="rounded-2xl -mt-16 sm:-mt-20 mx-4 sm:mx-8 shadow-lg">
                <CardContent className="p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start">
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                             <div className="relative -mt-16 sm:-mt-20 shrink-0">
                                <Skeleton className="h-24 w-24 sm:h-32 sm:w-32 rounded-full border-4 border-card" />
                             </div>
                             <div className="mt-2 sm:mt-0 text-center sm:text-left space-y-2">
                                <Skeleton className="h-8 w-48" />
                                <Skeleton className="h-5 w-64" />
                            </div>
                        </div>
                    </div>
                     <div className="mt-6 flex justify-center sm:justify-start gap-6 text-center">
                        <div className="space-y-1">
                            <Skeleton className="h-6 w-12" />
                            <Skeleton className="h-4 w-16" />
                        </div>
                         <div className="space-y-1">
                            <Skeleton className="h-6 w-8" />
                            <Skeleton className="h-4 w-12" />
                        </div>
                         <div className="space-y-1">
                            <Skeleton className="h-6 w-6" />
                            <Skeleton className="h-4 w-14" />
                        </div>
                    </div>
                </CardContent>
            </Card>
            <div className="mt-8 px-4 sm:px-8">
                 <Skeleton className="h-10 w-full max-w-sm mb-4" />
                 <div className="space-y-4">
                    <PostSkeleton />
                    <PostSkeleton />
                 </div>
            </div>
        </div>
    )
}


export default function ProfilePage({ params }: { params: Promise<{ uid: string }> }) {
    const { uid } = use(params);
    const [user, setUser] = useState<UserProfile | null>(null);
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState("posts");
    const [loadingTab, setLoadingTab] = useState(true);
    
    const currentUserId = '12345-placeholder';
    const isOwnProfile = uid === currentUserId;

    useEffect(() => {
        if (!uid) return;

        const fetchInitialData = async () => {
            setLoading(true);
            try {
                const userRef = doc(db, "users", uid);
                const userSnap = await getDoc(userRef);

                if (userSnap.exists()) {
                    const userData = userSnap.data();

                    const postsQuery = query(collection(db, "posts"), where("author.uid", "==", uid));
                    const postsSnapshot = await getDocs(postsQuery);

                    setUser({
                        id: userSnap.id,
                        name: userData.name || "Usuário",
                        bio: userData.bio || "Sem biografia.",
                        avatarId: userData.avatarId || "profile-avatar-large",
                        avatarUrl: userData.avatarUrl,
                        likedPosts: userData.likedPosts || [],
                        savedPosts: userData.savedPosts || [],
                        postCount: postsSnapshot.size,
                    });
                } else {
                    setError("Usuário não encontrado.");
                }
            } catch (err) {
                console.error("Error fetching user profile:", err);
                setError("Ocorreu um erro ao buscar o perfil.");
            } finally {
                setLoading(false);
            }
        };

        fetchInitialData();
    }, [uid]);
    
    useEffect(() => {
        if (!user || !uid) return;

        const fetchTabData = async () => {
            setLoadingTab(true);
            setPosts([]);
            const postsCol = collection(db, "posts");
            let q;

            try {
                if (activeTab === "posts") {
                    q = query(postsCol, where("author.uid", "==", uid), orderBy("createdAt", "desc"));
                } else if (activeTab === "likes" && isOwnProfile) {
                    if (user.likedPosts.length === 0) { setLoadingTab(false); return; }
                    q = query(postsCol, where("__name__", "in", user.likedPosts));
                } else if (activeTab === "saved" && isOwnProfile) {
                    if (user.savedPosts.length === 0) { setLoadingTab(false); return; }
                    q = query(postsCol, where("__name__", "in", user.savedPosts));
                }

                if (!q) { setLoadingTab(false); return; }
                const postSnapshot = await getDocs(q);

                // Fetch current user's data for likes/bookmarks
                const currentUserRef = doc(db, "users", currentUserId);
                const currentUserSnap = await getDoc(currentUserRef);
                const currentUserData = currentUserSnap.exists() ? currentUserSnap.data() : { savedPosts: [] };

                const postsData = postSnapshot.docs.map((doc: DocumentData) => {
                    const data = doc.data();
                    const likes = Array.isArray(data.likes) ? data.likes : [];
                    return {
                        id: doc.id,
                        author: data.author,
                        content: data.content,
                        createdAt: data.createdAt,
                        image: data.image || null,
                        likes: likes,
                        commentsCount: data.commentsCount || 0,
                        currentUserHasLiked: likes.includes(currentUserId),
                        currentUserHasBookmarked: (currentUserData.savedPosts || []).includes(doc.id),
                    } as Post;
                });
                
                if (activeTab === 'likes' && postsData.length > 0) {
                    // Firestore 'in' query doesn't guarantee order, so we re-order based on the user's likedPosts array
                    postsData.sort((a, b) => user.likedPosts.indexOf(b.id) - user.likedPosts.indexOf(a.id));
                } else if (activeTab === 'saved' && postsData.length > 0) {
                     postsData.sort((a, b) => user.savedPosts.indexOf(b.id) - user.savedPosts.indexOf(a.id));
                }

                setPosts(postsData);

            } catch (err) {
                console.error(`Error fetching ${activeTab}:`, err);
                setError(`Não foi possível carregar ${activeTab}.`);
            } finally {
                setLoadingTab(false);
            }
        };

        fetchTabData();
    }, [user, activeTab, uid, isOwnProfile, currentUserId]);


    if (loading) {
        return <ProfileSkeleton />;
    }

    if (error && !user) {
        return (
            <div className="text-center py-16 text-destructive">
                <p>{error}</p>
            </div>
        );
    }

    if (!user) {
        return null;
    }
    
    const profileAvatar = user.avatarUrl ? { imageUrl: user.avatarUrl, description: user.name, imageHint: "profile picture" } : PlaceHolderImages.find(img => img.id === user.avatarId);
    const profileBanner = PlaceHolderImages.find(img => img.id === 'profile-banner');

  return (
    <div className="max-w-5xl mx-auto">
        <div className="w-full h-40 md:h-64 rounded-2xl bg-muted overflow-hidden">
            {profileBanner && (
                <img 
                    src={profileBanner.imageUrl} 
                    alt={profileBanner.description} 
                    className="w-full h-full object-cover" 
                    data-ai-hint={profileBanner.imageHint}
                />
            )}
        </div>
        <Card className="rounded-2xl -mt-16 sm:-mt-20 mx-4 sm:mx-8 shadow-lg">
            <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start">
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                        <div className="relative -mt-16 sm:-mt-20 shrink-0">
                            <Avatar className="h-24 w-24 sm:h-32 sm:w-32 border-4 border-card">
                                <AvatarImage src={profileAvatar?.imageUrl} data-ai-hint={profileAvatar?.imageHint} />
                                <AvatarFallback className="text-4xl">
                                    {user.name ? user.name.charAt(0) : <User className="h-12 w-12" />}
                                </AvatarFallback>
                            </Avatar>
                        </div>
                        <div className="mt-2 sm:mt-0 text-center sm:text-left">
                            <h2 className="text-2xl font-bold">{user.name}</h2>
                            <p className="text-muted-foreground">{user.bio}</p>
                        </div>
                    </div>
                    {!isOwnProfile && (
                        <div className="flex gap-2 pt-4 sm:pt-2 justify-center w-full sm:w-auto">
                            <Button variant="outline"><UserPlus className="mr-2 h-4 w-4"/> Seguir</Button>
                            <Button><MessageCircle className="mr-2 h-4 w-4"/> Mensagem</Button>
                        </div>
                    )}
                </div>
                
                <div className="mt-6 flex justify-center sm:justify-start gap-6 text-center">
                    <div>
                        <p className="text-xl font-bold">{user.postCount}</p>
                        <p className="text-sm text-muted-foreground">Postagens</p>
                    </div>
                    <div>
                        <p className="text-xl font-bold">42</p>
                        <p className="text-sm text-muted-foreground">Tópicos</p>
                    </div>
                    <div>
                        <p className="text-xl font-bold">5</p>
                        <p className="text-sm text-muted-foreground">Cursos</p>
                    </div>
                </div>
            </CardContent>
        </Card>
        
        <div className="mt-8 px-4 sm:px-8">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList>
                    <TabsTrigger value="posts">Postagens</TabsTrigger>
                    {isOwnProfile && <TabsTrigger value="likes">Curtidas</TabsTrigger>}
                    {isOwnProfile && <TabsTrigger value="saved">Salvos</TabsTrigger>}
                </TabsList>
                <TabsContent value="posts" className="mt-6">
                   <ActivityTabContent
                        loading={loadingTab}
                        posts={posts}
                        currentUserId={currentUserId}
                        emptyMessage="Este usuário ainda não fez nenhuma postagem."
                    />
                </TabsContent>
                {isOwnProfile && (
                     <TabsContent value="likes" className="mt-6">
                        <ActivityTabContent
                            loading={loadingTab}
                            posts={posts}
                            currentUserId={currentUserId}
                            emptyMessage="Você ainda não curtiu nenhuma postagem."
                        />
                    </TabsContent>
                )}
                 {isOwnProfile && (
                    <TabsContent value="saved" className="mt-6">
                        <ActivityTabContent
                            loading={loadingTab}
                            posts={posts}
                            currentUserId={currentUserId}
                            emptyMessage="Você ainda não salvou nenhuma postagem."
                        />
                    </TabsContent>
                 )}
            </Tabs>
        </div>
    </div>
  );
}

function ActivityTabContent({ loading, posts, currentUserId, emptyMessage }: { loading: boolean, posts: Post[], currentUserId: string | null, emptyMessage: string }) {
    if (loading) {
        return (
            <div className="space-y-6 max-w-2xl mx-auto">
                <PostSkeleton />
                <PostSkeleton />
            </div>
        )
    }

    if (posts.length === 0) {
        return (
             <div className="text-center py-16 text-muted-foreground border-2 border-dashed rounded-2xl">
                <p>{emptyMessage}</p>
            </div>
        )
    }

    return (
        <div className="space-y-6 max-w-2xl mx-auto">
            {posts.map(post => (
                <PostCard key={post.id} post={post} currentUserId={currentUserId} />
            ))}
        </div>
    )
}
    


    