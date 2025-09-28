
"use client"

import { useState, useEffect, use, useRef } from "react";
import { doc, getDoc, collection, query, where, getDocs, orderBy, DocumentData, updateDoc } from "firebase/firestore";
import { db, storage } from "@/lib/firebase";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { UserPlus, MessageCircle, User, Camera } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PostCard } from "@/components/posts/post-card";
import { PostSkeleton } from "@/components/posts/post-skeleton";
import { ThreadCard, ThreadSkeleton } from "@/components/profile/thread-card";
import { CourseProfileCard, CourseProfileSkeleton } from "@/components/profile/course-card";
import { useToast } from "@/hooks/use-toast";

type UserProfile = {
    id: string;
    name: string;
    username: string;
    bio: string;
    avatarUrl?: string;
    likedPosts: string[];
    savedPosts: string[];
    enrolledCourses: string[];
    postCount: number;
    threadCount: number;
};

type Post = {
  id: string;
  author: {
    uid: string;
    name: string;
    username: string;
    avatarUrl?: string;
  };
  createdAt: any; // Can be Firestore Timestamp or string
  content: string;
  images?: string[];
  likes: string[]; // Array of user UIDs
  commentsCount: number;
  currentUserHasLiked: boolean;
  currentUserHasBookmarked: boolean;
};

type Thread = {
    id: string;
    title: string;
    createdAt: any;
    categoryId: string;
    categoryName?: string;
};

type Course = {
    id: string;
    title: string;
    imageId: string;
    progress?: number;
}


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
                                <Skeleton className="h-5 w-32" />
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
                            <Skeleton className="h-6 w-8" />
                            <Skeleton className="h-4 w-12" />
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


export default function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
    const { username: rawUsername } = use(params);
    const username = rawUsername.startsWith('%40') ? decodeURIComponent(rawUsername).substring(1) : rawUsername;
    const { toast } = useToast();
    const [user, setUser] = useState<UserProfile | null>(null);
    const [posts, setPosts] = useState<Post[]>([]);
    const [threads, setThreads] = useState<Thread[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState("posts");
    const [loadingTab, setLoadingTab] = useState(true);
    const [isUploading, setIsUploading] = useState(false);
    
    const fileInputRef = useRef<HTMLInputElement>(null);
    const currentUserId = '12345-placeholder';
    const [isOwnProfile, setIsOwnProfile] = useState(false);
    
    const fetchInitialData = async () => {
        if (!username) return;

        setLoading(true);
        try {
            const usersRef = collection(db, "users");
            const userQuery = query(usersRef, where("username", "==", username));
            const userSnapshot = await getDocs(userQuery);

            if (!userSnapshot.empty) {
                const userDoc = userSnapshot.docs[0];
                const userData = userDoc.data();
                
                // Now we have the user's UID
                const uid = userDoc.id;
                
                const postsQuery = query(collection(db, "posts"), where("author.uid", "==", uid));
                const postsSnapshot = await getDocs(postsQuery);
                
                const threadsQuery = query(collection(db, "forum_threads"), where("author.uid", "==", uid));
                const threadsSnapshot = await getDocs(threadsQuery);
                
                setIsOwnProfile(uid === currentUserId);

                setUser({
                    id: uid,
                    name: userData.name || "Usuário",
                    username: userData.username || "semusuario",
                    bio: userData.bio || "Sem biografia.",
                    avatarUrl: userData.avatarUrl,
                    likedPosts: userData.likedPosts || [],
                    savedPosts: userData.savedPosts || [],
                    enrolledCourses: userData.enrolledCourses || [],
                    postCount: postsSnapshot.size,
                    threadCount: threadsSnapshot.size,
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

    useEffect(() => {
        fetchInitialData();
         // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [username]);
    
    useEffect(() => {
        if (!user || !user.id) return;

        const fetchTabData = async () => {
            setLoadingTab(true);
            setPosts([]);
            setThreads([]);
            setCourses([]);
            const uid = user.id;

            try {
                 if (activeTab === 'posts' || (isOwnProfile && (activeTab === 'likes' || activeTab === 'saved'))) {
                    const postsCol = collection(db, "posts");
                    let q;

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
                            images: data.images || [],
                            likes: likes,
                            commentsCount: data.commentsCount || 0,
                            currentUserHasLiked: likes.includes(currentUserId),
                            currentUserHasBookmarked: (currentUserData.savedPosts || []).includes(doc.id),
                        } as Post;
                    });
                    
                    if (activeTab === 'likes' && postsData.length > 0) {
                        postsData.sort((a, b) => user.likedPosts.indexOf(b.id) - user.likedPosts.indexOf(a.id));
                    } else if (activeTab === 'saved' && postsData.length > 0) {
                        postsData.sort((a, b) => user.savedPosts.indexOf(b.id) - user.savedPosts.indexOf(a.id));
                    }

                    setPosts(postsData);
                } else if (activeTab === 'threads') {
                     const threadsQuery = query(collection(db, "forum_threads"), where("author.uid", "==", uid), orderBy("createdAt", "desc"));
                     const threadsSnapshot = await getDocs(threadsQuery);

                     const categoriesCache: Record<string, string> = {};

                     const threadsData = await Promise.all(threadsSnapshot.docs.map(async (doc: DocumentData) => {
                         const data = doc.data();
                         let categoryName = "Categoria";

                         if (data.categoryId) {
                             if(categoriesCache[data.categoryId]) {
                                 categoryName = categoriesCache[data.categoryId];
                             } else {
                                const catRef = (doc(db, "forum_categories", data.categoryId));
                                const catSnap = await getDoc(catRef);
                                if (catSnap.exists()) {
                                    categoryName = catSnap.data().name;
                                    categoriesCache[data.categoryId] = categoryName;
                                }
                             }
                         }

                         return {
                             id: doc.id,
                             title: data.title,
                             createdAt: data.createdAt,
                             categoryId: data.categoryId,
                             categoryName: categoryName
                         } as Thread;
                     }));
                     setThreads(threadsData);
                } else if (activeTab === 'courses') {
                    if (user.enrolledCourses.length === 0) { setLoadingTab(false); return; }

                    const coursesQuery = query(collection(db, "courses"), where("__name__", "in", user.enrolledCourses));
                    const coursesSnapshot = await getDocs(coursesQuery);
                    
                     const completedLessonsRef = collection(db, "users", uid, "completedLessons");
                     const completedLessonsSnap = await getDocs(completedLessonsRef);
                     const completedLessonsByCourse: Record<string, number> = {};
                     completedLessonsSnap.forEach(doc => {
                         const data = doc.data();
                         completedLessonsByCourse[data.courseId] = (completedLessonsByCourse[data.courseId] || 0) + 1;
                     });

                    const coursesData = await Promise.all(coursesSnapshot.docs.map(async (courseDoc) => {
                        let totalLessons = 0;
                        const modulesRef = collection(courseDoc.ref, "modules");
                        const modulesSnap = await getDocs(modulesRef);

                        for (const moduleDoc of modulesSnap.docs) {
                            const lessonsRef = collection(moduleDoc.ref, "lessons");
                            const lessonsSnap = await getDocs(lessonsRef);
                            totalLessons += lessonsSnap.size;
                        }
                        
                        const completedCount = completedLessonsByCourse[courseDoc.id] || 0;
                        const progress = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

                        return {
                            id: courseDoc.id,
                            title: courseDoc.data().title,
                            imageId: courseDoc.data().imageId,
                            progress: progress,
                        } as Course;
                    }));

                    setCourses(coursesData);
                }

            } catch (err) {
                console.error(`Error fetching ${activeTab}:`, err);
                setError(`Não foi possível carregar ${activeTab}.`);
            } finally {
                setLoadingTab(false);
            }
        };

        fetchTabData();
    }, [user, activeTab, isOwnProfile, currentUserId]);
    
     const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file && isOwnProfile && user) {
            setIsUploading(true);

            try {
                const filePath = `avatars/${user.id}/${file.name}`;
                const fileRef = storageRef(storage, filePath);
                
                const snapshot = await uploadBytes(fileRef, file);
                const avatarUrl = await getDownloadURL(snapshot.ref);

                const userRef = doc(db, "users", user.id);
                await updateDoc(userRef, { avatarUrl });

                setUser(prev => prev ? { ...prev, avatarUrl } : null);
                toast({ title: "Foto de perfil atualizada!" });
            } catch (error) {
                console.error("Error uploading avatar:", error);
                toast({ variant: "destructive", title: "Erro no Upload", description: "Não foi possível salvar sua nova foto." });
            } finally {
                setIsUploading(false);
            }
        }
    };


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
    
    const profileBanner = {
        "id": "profile-banner",
        "description": "Abstract colorful background",
        "imageUrl": "https://i.postimg.cc/wBS2gn3R/fundo-abstrato-colorido-com-design-elegante-para-sua-empresa-generative-ai.jpg",
        "imageHint": "abstract colorful background"
    };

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
                        <div className="relative -mt-16 sm:-mt-20 shrink-0 group">
                            <Avatar className="h-24 w-24 sm:h-32 sm:w-32 border-4 border-card">
                                <AvatarImage src={user.avatarUrl} />
                                <AvatarFallback className="text-4xl">
                                    {isUploading ? <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div> : (user.name ? user.name.charAt(0) : <User className="h-12 w-12" />)}
                                </AvatarFallback>
                            </Avatar>
                             {isOwnProfile && (
                                <>
                                    <input 
                                        type="file" 
                                        ref={fileInputRef} 
                                        onChange={handleAvatarChange}
                                        className="hidden" 
                                        accept="image/png, image/jpeg"
                                        disabled={isUploading}
                                    />
                                    <Button
                                        size="icon"
                                        variant="outline"
                                        className="absolute bottom-2 right-2 h-8 w-8 rounded-full bg-background/50 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={isUploading}
                                    >
                                        <Camera className="h-4 w-4" />
                                    </Button>
                                </>
                             )}
                        </div>
                        <div className="mt-2 sm:mt-0 text-center sm:text-left">
                            <h2 className="text-2xl font-bold">{user.name}</h2>
                            <p className="text-muted-foreground">@{user.username}</p>
                            <p className="text-muted-foreground mt-2">{user.bio}</p>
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
                        <p className="text-xl font-bold">{user.threadCount}</p>
                        <p className="text-sm text-muted-foreground">Tópicos</p>
                    </div>
                     <div>
                        <p className="text-xl font-bold">{user.enrolledCourses.length}</p>
                        <p className="text-sm text-muted-foreground">Cursos</p>
                    </div>
                </div>
            </CardContent>
        </Card>
        
        <div className="mt-8 px-4 sm:px-8">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList>
                    <TabsTrigger value="posts">Postagens</TabsTrigger>
                    <TabsTrigger value="threads">Tópicos</TabsTrigger>
                    <TabsTrigger value="courses">Cursos</TabsTrigger>
                    {isOwnProfile && <TabsTrigger value="likes">Curtidas</TabsTrigger>}
                    {isOwnProfile && <TabsTrigger value="saved">Salvos</TabsTrigger>}
                </TabsList>
                <TabsContent value="posts" className="mt-6">
                   <ActivityTabContent
                        loading={loadingTab}
                        posts={posts}
                        currentUserId={currentUserId}
                        emptyMessage="Este usuário ainda não fez nenhuma postagem."
                        type="posts"
                    />
                </TabsContent>
                 <TabsContent value="threads" className="mt-6">
                   <ActivityTabContent
                        loading={loadingTab}
                        threads={threads}
                        currentUserId={currentUserId}
                        emptyMessage="Este usuário ainda não criou nenhum tópico."
                        type="threads"
                    />
                </TabsContent>
                 <TabsContent value="courses" className="mt-6">
                    <ActivityTabContent
                        loading={loadingTab}
                        courses={courses}
                        currentUserId={currentUserId}
                        emptyMessage={isOwnProfile ? "Você ainda não se inscreveu em nenhum curso." : "Este usuário não está inscrito em nenhum curso."}
                        type="courses"
                    />
                </TabsContent>
                {isOwnProfile && (
                     <TabsContent value="likes" className="mt-6">
                        <ActivityTabContent
                            loading={loadingTab}
                            posts={posts}
                            currentUserId={currentUserId}
                            emptyMessage="Você ainda não curtiu nenhuma postagem."
                             type="posts"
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
                            type="posts"
                        />
                    </TabsContent>
                 )}
            </Tabs>
        </div>
    </div>
  );
}

function ActivityTabContent({ loading, posts, threads, courses, currentUserId, emptyMessage, type }: { 
    loading: boolean, 
    posts?: Post[], 
    threads?: Thread[], 
    courses?: Course[],
    currentUserId: string | null, 
    emptyMessage: string, 
    type: 'posts' | 'threads' | 'courses'
}) {
    if (loading) {
        return (
            <div className="space-y-6 max-w-2xl mx-auto">
                {type === 'posts' && <><PostSkeleton /><PostSkeleton /></>}
                {type === 'threads' && <><ThreadSkeleton /><ThreadSkeleton /></>}
                {type === 'courses' && <><CourseProfileSkeleton /><CourseProfileSkeleton /></>}
            </div>
        )
    }
    
    const noContent = (type === 'posts' && (!posts || posts.length === 0)) || 
                      (type === 'threads' && (!threads || threads.length === 0)) ||
                      (type === 'courses' && (!courses || courses.length === 0));

    if (noContent) {
        return (
             <div className="text-center py-16 text-muted-foreground border-2 border-dashed rounded-2xl">
                <p>{emptyMessage}</p>
            </div>
        )
    }

    return (
        <div className="space-y-4 max-w-2xl mx-auto">
            {type === 'posts' && posts?.map(post => (
                <PostCard key={post.id} post={post} currentUserId={currentUserId} />
            ))}
            {type === 'threads' && threads?.map(thread => (
                <ThreadCard key={thread.id} thread={thread} />
            ))}
            {type === 'courses' && courses?.map(course => (
                <CourseProfileCard key={course.id} course={course} />
            ))}
        </div>
    )
}
