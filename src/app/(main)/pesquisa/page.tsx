

"use client"

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { collection, query, where, getDocs, orderBy, getDoc, doc, DocumentData } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Card, CardContent } from "@/components/ui/card";
import NextImage from "next/image";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Book, MessageSquare, FileText } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { PostCard } from "@/components/posts/post-card";

// TODO: Replace with actual authenticated user ID
const currentUserId = "12345-placeholder"; 

type Course = {
    id: string;
    title: string;
    description: string;
    imageId: string;
}

type UserResult = {
    id: string;
    name: string;
    username: string;
    avatarUrl?: string;
}

type Thread = {
    id: string;
    title: string;
    categoryName: string;
    categoryId: string;
    createdAt: any;
}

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
  likes: string[]; // Array of user UIDs
  commentsCount: number;
  currentUserHasLiked: boolean;
  currentUserHasBookmarked: boolean;
};


function CourseCard({ course }: { course: Course }) {
  const imageId = course.imageId || 'course-react'; // Fallback image
  const image = {
      "id": imageId,
      "imageUrl": `https://picsum.photos/seed/${imageId}/600/400`,
      "description": "Placeholder image",
      "imageHint": "technology abstract"
  }


  return (
    <Link href={`/curso/${course.id}`} className="block group">
      <Card className="rounded-2xl overflow-hidden shadow-md transition-transform group-hover:scale-[1.02] group-hover:shadow-xl">
        <div className="aspect-[16/9] overflow-hidden">
             <NextImage
                src={image.imageUrl}
                alt={image.description}
                width={600}
                height={338}
                className="w-full h-full object-cover transition-transform group-hover:scale-110"
                data-ai-hint={image.imageHint}
            />
        </div>
        <CardContent className="p-4">
            <h3 className="font-semibold text-lg truncate group-hover:text-primary">{course.title}</h3>
            <p className="text-sm text-muted-foreground line-clamp-2">{course.description}</p>
        </CardContent>
      </Card>
    </Link>
  );
}

function UserCard({ user }: { user: UserResult }) {
    return (
        <Link href={`/${user.username}`} className="block group">
            <Card className="p-4 flex items-center gap-4 hover:bg-accent/50 transition-colors">
                <Avatar className="h-12 w-12">
                    <AvatarImage src={user.avatarUrl} />
                    <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="font-semibold group-hover:text-primary">{user.name}</p>
                    <p className="text-sm text-muted-foreground">@{user.username}</p>
                </div>
            </Card>
        </Link>
    )
}

function ThreadCard({ thread }: { thread: Thread }) {
    const formattedDate = thread.createdAt?.toDate ? formatDistanceToNow(thread.createdAt.toDate(), { addSuffix: true, locale: ptBR }) : '';
    return (
        <Link href={`/forum/${thread.categoryId}/${thread.id}`} className="block group">
             <Card className="p-4 hover:bg-accent/50 transition-colors">
                <h3 className="font-semibold group-hover:text-primary">{thread.title}</h3>
                <p className="text-sm text-muted-foreground">
                    em <span className="font-medium">{thread.categoryName}</span> - {formattedDate}
                </p>
            </Card>
        </Link>
    )
}

function ResultSkeleton() {
    return <Skeleton className="h-24 w-full" />
}


function SearchResults() {
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get('q');
  
  const [courses, setCourses] = useState<Course[]>([]);
  const [users, setUsers] = useState<UserResult[]>([]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const performSearch = async () => {
      if (!searchQuery) {
        setLoading(false);
        setCourses([]);
        setUsers([]);
        setThreads([]);
        setPosts([]);
        return;
      }
      setLoading(true);

      try {
        // In a real app, this would be a single call to a dedicated search service (e.g., Algolia, Typesense).
        // Here, we simulate it with multiple Firestore queries. This approach is not scalable or efficient for production.
        // Firestore doesn't support full-text search natively, so we are doing a basic "starts-with" query.
        
        const coursesQuery = query(
            collection(db, "courses"), 
            where("status", "==", "Publicado"),
            orderBy("title"),
            where("title", ">=", searchQuery),
            where("title", "<=", searchQuery + '\uf8ff')
        );
        
        const usersQuery = query(
            collection(db, "users"),
            orderBy("name"),
            where("name", ">=", searchQuery),
            where("name", "<=", searchQuery + '\uf8ff')
        );
        
        const threadsQuery = query(
            collection(db, "forum_threads"),
            orderBy("title"),
            where("title", ">=", searchQuery),
            where("title", "<=", searchQuery + '\uf8ff')
        );

        const postsQuery = query(
            collection(db, "posts"),
            orderBy("content"),
            where("content", ">=", searchQuery),
            where("content", "<=", searchQuery + '\uf8ff')
        );

        const [coursesSnapshot, usersSnapshot, threadsSnapshot, postsSnapshot] = await Promise.all([
            getDocs(coursesQuery),
            getDocs(usersQuery),
            getDocs(threadsQuery),
            getDocs(postsQuery),
        ]);

        const coursesList = coursesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Course));
        
        const usersList = usersSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as UserResult));

        const categoriesCache: Record<string, string> = {};
        const threadsList = await Promise.all(threadsSnapshot.docs.map(async (threadDoc) => {
            const data = threadDoc.data();
            let categoryName = "Categoria";
            if (data.categoryId) {
                if(categoriesCache[data.categoryId]) {
                    categoryName = categoriesCache[data.categoryId];
                } else {
                    const catRef = doc(db, "forum_categories", data.categoryId);
                    const catSnap = await getDoc(catRef);
                    if (catSnap.exists()) {
                        const catData = catSnap.data();
                        if (catData) {
                            categoryName = catData.name;
                        }
                        categoriesCache[data.categoryId] = categoryName;
                    }
                }
            }
            return { id: threadDoc.id, categoryName, ...data } as Thread;
        }));

        let currentUserData: DocumentData | null = null;
        if(currentUserId) {
            const userRef = doc(db, "users", currentUserId);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
                currentUserData = userSnap.data();
            }
        }
        const userLikedPosts = currentUserData?.likedPosts || [];
        const userSavedPosts = currentUserData?.savedPosts || [];

        const postsList = postsSnapshot.docs.map(doc => {
            const data = doc.data();
            const likes = Array.isArray(data.likes) ? data.likes : [];
            return {
                id: doc.id,
                ...data,
                likes: likes,
                currentUserHasLiked: likes.includes(currentUserId),
                currentUserHasBookmarked: userSavedPosts.includes(doc.id),
            } as Post;
        });

        setCourses(coursesList);
        setUsers(usersList);
        setThreads(threadsList);
        setPosts(postsList);

      } catch (error) {
        console.error("Error searching:", error);
      } finally {
        setLoading(false);
      }
    };
    performSearch();
  }, [searchQuery]);

  const noResults = !loading && courses.length === 0 && users.length === 0 && threads.length === 0 && posts.length === 0;

  return (
    <div>
      <h1 className="text-3xl font-bold">Resultados da Pesquisa</h1>
      <p className="text-muted-foreground mt-2">
        {searchQuery ? <>Mostrando resultados para: <span className="font-semibold text-primary">{searchQuery}</span></> : "Por favor, digite um termo para pesquisar."}
      </p>

      {noResults ? (
         <div className="mt-8 text-center border-2 border-dashed rounded-2xl p-12">
            <p className="text-muted-foreground">Nenhum resultado encontrado para sua busca.</p>
            <p className="text-sm text-muted-foreground">Tente um termo de busca diferente.</p>
        </div>
      ) : (
        <Tabs defaultValue="courses" className="mt-8">
            <TabsList>
                <TabsTrigger value="courses" disabled={loading || courses.length === 0}>
                    <Book className="mr-2 h-4 w-4" /> Cursos ({courses.length})
                </TabsTrigger>
                <TabsTrigger value="users" disabled={loading || users.length === 0}>
                    <User className="mr-2 h-4 w-4" /> Usuários ({users.length})
                </TabsTrigger>
                 <TabsTrigger value="threads" disabled={loading || threads.length === 0}>
                    <MessageSquare className="mr-2 h-4 w-4" /> Tópicos ({threads.length})
                </TabsTrigger>
                <TabsTrigger value="posts" disabled={loading || posts.length === 0}>
                    <FileText className="mr-2 h-4 w-4" /> Postagens ({posts.length})
                </TabsTrigger>
            </TabsList>
            <TabsContent value="courses">
                 {loading ? (
                    <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-64"/>)}
                    </div>
                ) : courses.length > 0 ? (
                    <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {courses.map((course) => <CourseCard key={course.id} course={course} />)}
                    </div>
                ) : null}
            </TabsContent>
            <TabsContent value="users">
                {loading ? (
                     <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 3 }).map((_, i) => <ResultSkeleton key={i} />)}
                    </div>
                ) : users.length > 0 ? (
                    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {users.map((user) => <UserCard key={user.id} user={user} />)}
                    </div>
                ) : null}
            </TabsContent>
            <TabsContent value="threads">
                {loading ? (
                     <div className="mt-6 space-y-4">
                        {Array.from({ length: 3 }).map((_, i) => <ResultSkeleton key={i} />)}
                    </div>
                ) : threads.length > 0 ? (
                     <div className="mt-6 space-y-4">
                        {threads.map((thread) => <ThreadCard key={thread.id} thread={thread} />)}
                    </div>
                ) : null}
            </TabsContent>
             <TabsContent value="posts">
                {loading ? (
                     <div className="mt-6 space-y-4 max-w-2xl mx-auto">
                        <ResultSkeleton />
                        <ResultSkeleton />
                    </div>
                ) : posts.length > 0 ? (
                     <div className="mt-6 space-y-4 max-w-2xl mx-auto">
                        {posts.map((post) => <PostCard key={post.id} post={post} currentUserId={currentUserId} />)}
                    </div>
                ) : null}
            </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

export default function SearchPage() {
    return (
        <Suspense fallback={<div>Carregando...</div>}>
            <SearchResults />
        </Suspense>
    )
}

    