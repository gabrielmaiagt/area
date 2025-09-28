
"use client"

import {
  Card,
  CardContent,
} from "@/components/ui/card";
import PlaceHolderImages from "@/lib/placeholder-images.json";
import NextImage from "next/image";
import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, where, doc, getDoc } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { PlayCircle, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Course = {
    id: string;
    title: string;
    authorName?: string;
    imageId: string;
    status: "Publicado" | "Rascunho";
    progress?: number;
}

function CourseCard({ course }: { course: Course }) {
  const image = PlaceHolderImages.find(img => img.id === course.imageId);
  if (!image) return null;

  const hasStarted = course.progress !== undefined && course.progress > 0;

  return (
    <Link href={`/curso/${course.id}`} className="block group">
      <Card className="rounded-2xl overflow-hidden shadow-md transition-all duration-300 ease-in-out hover:shadow-xl hover:-translate-y-1">
        <div className="aspect-[16/9] overflow-hidden">
             <NextImage
                src={image.imageUrl}
                alt={image.description}
                width={600}
                height={338}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                data-ai-hint={image.imageHint}
            />
        </div>
        <CardContent className="p-4 space-y-2">
            <h3 className="font-semibold text-lg truncate group-hover:text-primary">{course.title}</h3>
            {course.authorName && <p className="text-sm text-muted-foreground">por {course.authorName}</p>}
             {hasStarted ? (
                <div className="pt-2">
                    <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-primary">Progresso</span>
                        <span className="text-xs font-semibold text-primary">{course.progress}%</span>
                    </div>
                    <Progress value={course.progress} className="h-2" />
                </div>
            ) : (
                <Button variant="secondary" className="w-full mt-2">
                    <PlayCircle className="mr-2 h-4 w-4"/>
                    Começar
                </Button>
            )}
        </CardContent>
      </Card>
    </Link>
  );
}

function CourseCardSkeleton() {
    return (
        <Card className="rounded-2xl overflow-hidden">
            <Skeleton className="w-full aspect-[16/9]" />
            <CardContent className="p-4 space-y-3">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                 <Skeleton className="h-8 w-full mt-2" />
            </CardContent>
        </Card>
    )
}

export default function MyCoursesPage() {
  const { currentUserId } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all', 'active', 'completed'

   useEffect(() => {
    const fetchCourses = async () => {
      if (!currentUserId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        // 1. Get user's enrolled courses
        const userRef = doc(db, "users", currentUserId);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists() || !userSnap.data().enrolledCourses || userSnap.data().enrolledCourses.length === 0) {
            setCourses([]);
            setLoading(false);
            return;
        }
        const enrolledIds: string[] = userSnap.data().enrolledCourses;

        // 2. Get course details for enrolled courses
        const coursesQuery = query(collection(db, "courses"), where("__name__", "in", enrolledIds));
        const coursesSnapshot = await getDocs(coursesQuery);
        
        // 3. Get user's lesson progress
        const completedLessonsRef = collection(db, "users", currentUserId, "completedLessons");
        const completedLessonsSnap = await getDocs(completedLessonsRef);
        const completedLessonsByCourse: Record<string, number> = {};
        completedLessonsSnap.forEach(doc => {
            const data = doc.data();
            completedLessonsByCourse[data.courseId] = (completedLessonsByCourse[data.courseId] || 0) + 1;
        });

        // 4. Combine data and calculate progress
        const coursesList = await Promise.all(coursesSnapshot.docs.map(async (courseDoc) => {
            const data = courseDoc.data();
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
            
            // TODO: Get author name for each course if needed
            return {
                id: courseDoc.id,
                title: data.title || "Curso sem título",
                imageId: data.imageId || "course-react",
                status: data.status,
                progress: progress,
            } as Course;
        }));
        setCourses(coursesList.filter(c => c.status === "Publicado"));
      } catch (error) {
        console.error("Error fetching courses:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, [currentUserId]);

  const filteredCourses = useMemo(() => {
    return courses
      .filter(course => 
        course.title.toLowerCase().includes(searchQuery.toLowerCase())
      )
      .filter(course => {
        if (statusFilter === 'all') return true;
        if (statusFilter === 'active') return course.progress !== undefined && course.progress < 100;
        if (statusFilter === 'completed') return course.progress === 100;
        return true;
      });
  }, [courses, searchQuery, statusFilter]);

  if (!currentUserId && !loading) {
    return (
        <div className="text-center py-16">
            <h1 className="text-2xl font-bold mb-2">Acesse seus cursos</h1>
            <p className="text-muted-foreground mb-4">Faça login para ver os cursos em que você está inscrito.</p>
            <Button asChild>
                <Link href="/entrar">Fazer Login</Link>
            </Button>
        </div>
    )
  }

  return (
    <div>
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-8">
            <h1 className="text-3xl font-bold">Meus Cursos</h1>
            <div className="flex items-center gap-2">
                <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Buscar..." 
                        className="pl-9"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                    />
                </div>
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline">
                            {statusFilter === 'all' && 'Todos'}
                            {statusFilter === 'active' && 'Ativos'}
                            {statusFilter === 'completed' && 'Concluídos'}
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuRadioGroup value={statusFilter} onValueChange={setStatusFilter}>
                            <DropdownMenuRadioItem value="all">Todos</DropdownMenuRadioItem>
                            <DropdownMenuRadioItem value="active">Ativos</DropdownMenuRadioItem>
                            <DropdownMenuRadioItem value="completed">Concluídos</dbtable-cellropdownMenuRadioItem>
                        </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
      
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
                <CourseCardSkeleton key={i} />
            ))}
        </div>
      ) : filteredCourses.length > 0 ? (
         <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
        </div>
      ) : (
        <div className="mt-8 text-center border-2 border-dashed rounded-2xl p-12">
            <p className="text-muted-foreground">
                {searchQuery ? 'Nenhum curso encontrado para sua busca.' : 'Você ainda não se inscreveu em nenhum curso.'}
            </p>
            {!searchQuery && (
                 <Button asChild variant="secondary" className="mt-4">
                    <Link href="/">Explorar Cursos</Link>
                </Button>
            )}
        </div>
      )}
    </div>
  );
}
