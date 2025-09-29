
"use client";

import { use, Suspense, useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  orderBy,
  where,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle, CheckCircle2, Circle } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

type Course = {
  id: string;
  title: string;
  description: string;
};

type Module = {
  id: string;
  title: string;
  order: number;
  lessons: Lesson[];
};

type Lesson = {
  id: string;
  title: string;
  order: number;
  description?: string;
  videoUrl?: string;
  isCompleted?: boolean;
};

function CourseLessonItem({
  lesson,
  courseId,
  isActive,
}: {
  lesson: Lesson;
  courseId: string;
  isActive: boolean;
}) {
  const Icon = lesson.isCompleted ? CheckCircle2 : Circle;

  return (
    <Button
      asChild
      variant="ghost"
      className={cn(
        "flex w-full items-center justify-start gap-3 rounded-md px-3 py-2.5 text-left text-sm transition-colors h-auto",
        isActive
          ? "bg-primary/10 text-primary font-medium"
          : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
      )}
    >
      <Link href={`/licao/${lesson.id}?courseId=${courseId}`}>
        <Icon
          className={cn(
            "h-4 w-4 shrink-0",
            lesson.isCompleted && "text-green-500",
            isActive && "text-primary"
          )}
        />
        <span className="flex-1">{lesson.title}</span>
      </Link>
    </Button>
  );
}

function CourseSidebar({
  modules,
  courseId,
  activeLessonId,
}: {
  modules: Module[];
  courseId: string;
  activeLessonId: string | null;
}) {
  const defaultOpenModules = modules
    .filter(m => m.lessons.some(l => l.id === activeLessonId))
    .map(m => m.id);

  return (
    <Card className="h-full rounded-2xl">
      <CardContent className="p-3">
        <Accordion
          type="multiple"
          defaultValue={defaultOpenModules}
          className="w-full"
        >
          {modules.map((module) => (
            <AccordionItem key={module.id} value={module.id}>
              <AccordionTrigger className="px-3 text-base font-semibold hover:no-underline">
                {module.title}
              </AccordionTrigger>
              <AccordionContent>
                <div className="flex flex-col gap-1 p-1">
                  {module.lessons.map((lesson) => (
                    <CourseLessonItem
                      key={lesson.id}
                      lesson={lesson}
                      courseId={courseId}
                      isActive={activeLessonId === lesson.id}
                    />
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </CardContent>
    </Card>
  );
}

function LessonContent({ lessonId }: { lessonId: string }) {
  const searchParams = useSearchParams();
  const courseId = searchParams.get("courseId");
  const { toast } = useToast();
  const { currentUserId } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [isCompleting, setIsCompleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLessonData = useCallback(async () => {
      if (!courseId || !lessonId) {
        setError("IDs de curso ou aula inválidos.");
        setLoading(false);
        return;
      }
      
      setLoading(true);
      setError(null);
      try {
        // Check for completed lessons
        let completedLessons: string[] = [];
        if(currentUserId) {
            const completedLessonsRef = collection(db, "users", currentUserId, "completedLessons");
            const q = query(completedLessonsRef, where("courseId", "==", courseId));
            const completedSnapshot = await getDocs(q);
            completedLessons = completedSnapshot.docs.map(d => d.data().lessonId);
        }

        // Fetch course, modules, and lessons
        const courseRef = doc(db, "courses", courseId);
        const courseSnap = await getDoc(courseRef);

        if (!courseSnap.exists() || courseSnap.data().status !== "Publicado") {
          throw new Error("Curso não encontrado ou não está disponível.");
        }
        setCourse({ id: courseSnap.id, ...courseSnap.data() } as Course);

        const modulesCollection = collection(db, "courses", courseId, "modules");
        const qModules = query(modulesCollection, orderBy("order"));
        const modulesSnapshot = await getDocs(qModules);

        let foundLesson: Lesson | null = null;
        const modulesList: Module[] = [];
        
        for (const moduleDoc of modulesSnapshot.docs) {
            const lessonsCollection = collection(moduleDoc.ref, "lessons");
            const qLessons = query(lessonsCollection, orderBy("order"));
            const lessonsSnapshot = await getDocs(qLessons);
            
            const lessonsList: Lesson[] = [];
            lessonsSnapshot.forEach(lessonDoc => {
                const isCompleted = completedLessons.includes(lessonDoc.id);
                const lessonData = { id: lessonDoc.id, ...lessonDoc.data(), isCompleted } as Lesson;
                lessonsList.push(lessonData);
                if (lessonDoc.id === lessonId) {
                    foundLesson = lessonData;
                }
            });

            modulesList.push({
                id: moduleDoc.id,
                ...(moduleDoc.data() as Omit<Module, "id" | "lessons">),
                lessons: lessonsList,
            });
        }
        setModules(modulesList);

        if (foundLesson) {
          setLesson(foundLesson);
        } else {
          throw new Error("Aula não encontrada neste curso.");
        }

      } catch (err: any) {
        console.error("Error fetching lesson data:", err);
        setError(err.message || "Falha ao carregar os dados da aula.");
      } finally {
        setLoading(false);
      }
    }, [courseId, lessonId, currentUserId]);

  useEffect(() => {
    fetchLessonData();
  }, [fetchLessonData]);
  
  const handleMarkAsComplete = async () => {
    if (!currentUserId || !courseId || !lessonId || !lesson || lesson.isCompleted) {
        return;
    }
    setIsCompleting(true);
    try {
        const completedLessonsRef = collection(db, "users", currentUserId, "completedLessons");
        await addDoc(completedLessonsRef, {
            userId: currentUserId,
            courseId: courseId,
            lessonId: lessonId,
            completedAt: serverTimestamp()
        });
        
        // Optimistic update of UI
        setLesson(prev => prev ? { ...prev, isCompleted: true } : null);
        setModules(prev => prev.map(m => ({
            ...m,
            lessons: m.lessons.map(l => l.id === lessonId ? { ...l, isCompleted: true } : l)
        })));

        toast({
            title: "Aula concluída!",
            description: `Você marcou "${lesson.title}" como concluída.`
        });
    } catch (error) {
        console.error("Error marking lesson as complete:", error);
        toast({ variant: "destructive", title: "Erro", description: "Não foi possível marcar a aula como concluída." });
    } finally {
        setIsCompleting(false);
    }
  }


  if (loading) {
    return <LessonContentSkeleton />;
  }

  if (error) {
    return <div className="text-center py-10 text-destructive">{error}</div>;
  }
  
  if (!course || !lesson || !courseId) {
      return <div className="text-center py-10 text-muted-foreground">Não foi possível carregar a aula.</div>
  }
  
  const isYoutubeVideo = lesson.videoUrl && (lesson.videoUrl.includes('youtube.com') || lesson.videoUrl.includes('youtu.be'));
  const embedUrl = isYoutubeVideo && lesson.videoUrl ? `https://www.youtube.com/embed/${lesson.videoUrl.split('v=')[1]?.split('&')[0] || lesson.videoUrl.split('/').pop()}` : null;


  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr,380px] gap-8">
      {/* Main Content */}
      <div className="space-y-6">
        <div>
            <Button variant="outline" size="sm" asChild className="mb-4">
                <Link href={`/curso/${courseId}`}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Voltar para o curso
                </Link>
            </Button>
            <h1 className="text-3xl font-bold tracking-tight">{lesson.title}</h1>
        </div>
        <Card className="aspect-video w-full rounded-2xl overflow-hidden flex items-center justify-center bg-muted">
           {embedUrl ? (
                <iframe
                    className="w-full h-full"
                    src={embedUrl}
                    title="YouTube video player"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                ></iframe>
            ) : (
                <p className="text-muted-foreground text-center px-4">
                    Nenhum vídeo disponível para esta aula.
                </p>
            )}
        </Card>
        
        <div className="prose dark:prose-invert max-w-none">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold mb-0">Sobre esta aula</h2>
                 <Button
                    onClick={handleMarkAsComplete}
                    disabled={isCompleting || lesson.isCompleted}
                    variant={lesson.isCompleted ? "secondary" : "default"}
                    >
                    <CheckCircle className="mr-2 h-4 w-4" />
                    {lesson.isCompleted ? "Aula Concluída" : "Marcar como Concluída"}
                </Button>
            </div>
            <p className="text-muted-foreground whitespace-pre-wrap">
                {lesson.description || "O instrutor não adicionou uma descrição para esta aula."}
            </p>
        </div>
      </div>

      {/* Sidebar */}
      <div className="lg:col-start-2">
        <h2 className="text-xl font-bold mb-3">{course.title}</h2>
        <CourseSidebar
          modules={modules}
          courseId={courseId}
          activeLessonId={lessonId}
        />
      </div>
    </div>
  );
}


export default function LessonPage({ params }: { params: Promise<{ lessonId: string }> }) {
    const { lessonId } = use(params);
  return (
    <Suspense fallback={<LessonContentSkeleton />}>
      <LessonContent lessonId={lessonId} />
    </Suspense>
  );
}


function LessonContentSkeleton() {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr,380px] gap-8">
            <div className="space-y-6">
                <Skeleton className="h-10 w-44" />
                <Skeleton className="h-9 w-3/4" />
                <Skeleton className="aspect-video w-full rounded-2xl" />
                <div className="space-y-3 pt-4">
                    <Skeleton className="h-6 w-48" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-5/6" />
                </div>
            </div>
            <div className="lg:col-start-2 space-y-4">
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-[500px] w-full rounded-2xl" />
            </div>
      </div>
    )
}
