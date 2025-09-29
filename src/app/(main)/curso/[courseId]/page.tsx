
"use client";

import { use, useCallback, useEffect, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  orderBy,
  updateDoc,
  arrayUnion,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, Circle, Star, Users, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import NextImage from "next/image";
import PlaceHolderImages from "@/lib/placeholder-images.json";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

type Course = {
  id: string;
  title: string;
  description: string;
  imageId: string;
  status: "Publicado" | "Rascunho";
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
  isCompleted?: boolean;
};

type UserData = {
    enrolledCourses: string[];
}

function CourseLessonItem({
  lesson,
  courseId,
  isActive,
  onClick,
}: {
  lesson: Lesson;
  courseId: string;
  isActive: boolean;
  onClick: () => void;
}) {
  const Icon = lesson.isCompleted ? CheckCircle2 : Circle;

  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm transition-colors",
        isActive
          ? "bg-primary/10 text-primary font-medium"
          : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
      )}
    >
      <Icon
        className={cn(
          "h-4 w-4 shrink-0",
          lesson.isCompleted && "text-green-500",
          isActive && "text-primary"
        )}
      />
      <span className="flex-1">{lesson.title}</span>
    </button>
  );
}

function CourseSidebar({
  modules,
  courseId,
  activeLesson,
  onLessonClick,
}: {
  modules: Module[];
  courseId: string;
  activeLesson: string | null;
  onLessonClick: (lessonId: string) => void;
}) {
  const defaultOpenModule = modules.find(m => m.lessons.some(l => l.id === activeLesson));

  return (
    <Card className="h-full rounded-2xl">
      <CardContent className="p-3">
        <Accordion
          type="single"
          collapsible
          defaultValue={defaultOpenModule?.id}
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
                      isActive={activeLesson === lesson.id}
                      onClick={() => onLessonClick(lesson.id)}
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

export default function CoursePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = use(params);
  const { toast } = useToast();
  const { currentUserId } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeLesson, setActiveLesson] = useState<string | null>(null);

  const fetchCourseData = useCallback(async () => {
    if (!courseId) return;

    setLoading(true);
    setError(null);
    try {
      // Check user enrollment status first
      let userIsEnrolled = false;
      let completedLessons: string[] = [];

      if (currentUserId) {
        const userRef = doc(db, "users", currentUserId);
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
           const userData = userSnap.data() as UserData;
           userIsEnrolled = (userData.enrolledCourses || []).includes(courseId);
           setIsEnrolled(userIsEnrolled);
        }
        
        if (userIsEnrolled) {
            const completedLessonsRef = collection(db, "users", currentUserId, "completedLessons");
            const q = query(completedLessonsRef, where("courseId", "==", courseId));
            const completedSnapshot = await getDocs(q);
            completedLessons = completedSnapshot.docs.map(d => d.data().lessonId);
        }
      }

      // Fetch course details
      const courseRef = doc(db, "courses", courseId);
      const courseSnap = await getDoc(courseRef);

      if (!courseSnap.exists() || courseSnap.data().status !== "Publicado") {
        throw new Error("Curso não encontrado ou não está disponível.");
      }

      const courseData = courseSnap.data() as Omit<Course, "id">;
      setCourse({
        id: courseSnap.id,
        ...courseData,
      });

      // If user is enrolled, fetch modules and lessons
      if (userIsEnrolled) {
        const modulesCollection = collection(db, "courses", courseId, "modules");
        const qModules = query(modulesCollection, orderBy("order"));
        const modulesSnapshot = await getDocs(qModules);

        const modulesList: Module[] = [];
        for (const moduleDoc of modulesSnapshot.docs) {
          const lessonsCollection = collection(moduleDoc.ref, "lessons");
          const qLessons = query(lessonsCollection, orderBy("order"));
          const lessonsSnapshot = await getDocs(qLessons);
          const lessonsList = lessonsSnapshot.docs.map(
            (d) => ({
                id: d.id,
                ...d.data(),
                isCompleted: completedLessons.includes(d.id),
             } as Lesson)
          );

          modulesList.push({
            id: moduleDoc.id,
            ...(moduleDoc.data() as Omit<Module, "id" | "lessons">),
            lessons: lessonsList,
          });
        }
        setModules(modulesList);
        
        if (modulesList.length > 0 && modulesList[0].lessons.length > 0) {
            setActiveLesson(modulesList[0].lessons[0].id);
        }
      }
    } catch (err: any) {
      console.error("Error fetching course data:", err);
      setError(err.message || "Falha ao carregar o curso.");
    } finally {
      setLoading(false);
    }
  }, [courseId, currentUserId]);

  useEffect(() => {
    fetchCourseData();
  }, [fetchCourseData]);

  const handleEnroll = async () => {
      if (!currentUserId || !courseId) return;

      setIsEnrolling(true);
      try {
        const userRef = doc(db, "users", currentUserId);
        await updateDoc(userRef, {
            enrolledCourses: arrayUnion(courseId)
        });

        toast({
            title: "Inscrição realizada!",
            description: `Você agora tem acesso ao curso "${course?.title}".`,
        });

        // Re-fetch data to show course content
        fetchCourseData();

      } catch (error) {
        console.error("Error enrolling in course: ", error);
         toast({
            variant: "destructive",
            title: "Erro na inscrição",
            description: "Não foi possível realizar sua inscrição. Tente novamente.",
        });
      } finally {
        setIsEnrolling(false);
      }
  }


  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-96 w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-5/6" />
            </div>
            <div className="lg:col-span-1">
                <Skeleton className="h-24 w-full rounded-2xl" />
            </div>
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="text-center py-10 text-destructive">{error}</div>;
  }

  if (!course) {
    return null;
  }
  
  const courseImage = PlaceHolderImages.find((p: any) => p.id === course.imageId);
  const activeLessonData = modules.flatMap(m => m.lessons).find(l => l.id === activeLesson);


  // Render state for ENROLLED users
  if (isEnrolled) {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr,380px] gap-8">
        {/* Main Content */}
        <div className="space-y-4">
            <div>
            <h1 className="text-3xl font-bold">{course.title}</h1>
            <p className="text-muted-foreground mt-2">{course.description}</p>
            </div>
            <Card className="aspect-video w-full rounded-2xl overflow-hidden flex items-center justify-center bg-muted">
            {activeLesson ? (
                    <div className="text-center">
                        <h2 className="text-xl font-semibold">{activeLessonData?.title}</h2>
                        <p className="text-muted-foreground">O conteúdo do vídeo da aula aparecerá aqui.</p>
                        <Button asChild className="mt-4">
                            <Link href={`/licao/${activeLesson}?courseId=${courseId}`}>
                                Iniciar Aula
                            </Link>
                        </Button>
                    </div>
                ) : (
                    <p className="text-muted-foreground">Selecione uma aula para começar.</p>
                )}
            </Card>
        </div>

        {/* Sidebar */}
        <div className="lg:col-start-2">
            <CourseSidebar
            modules={modules}
            courseId={courseId}
            activeLesson={activeLesson}
            onLessonClick={(id) => setActiveLesson(id)}
            />
        </div>
        </div>
    );
  }

  // Render state for NOT ENROLLED users
  return (
    <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            <div className="space-y-4">
                 <h1 className="text-4xl font-bold tracking-tight">{course.title}</h1>
                 <p className="text-lg text-muted-foreground">{course.description}</p>
                 <div className="flex items-center gap-4 text-sm text-muted-foreground pt-2">
                     <div className="flex items-center gap-1.5">
                        <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                        <span className="font-semibold text-foreground">4.8</span>
                        <span>(256 avaliações)</span>
                     </div>
                     <div className="flex items-center gap-1.5">
                        <Users className="w-4 h-4" />
                        <span>1.2k Alunos</span>
                     </div>
                     <div className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4" />
                        <span>4h 30min</span>
                     </div>
                 </div>
                 <div className="pt-4">
                    <Button size="lg" className="w-full sm:w-auto" onClick={handleEnroll} disabled={isEnrolling}>
                        {isEnrolling ? "Processando..." : "Inscrever-se neste curso"}
                    </Button>
                 </div>
            </div>
             <div className="order-first lg:order-last">
                <Card className="rounded-2xl overflow-hidden shadow-lg">
                     {courseImage && (
                        <div className="aspect-video">
                            <NextImage 
                                src={courseImage.imageUrl} 
                                alt={courseImage.description}
                                width={600}
                                height={338}
                                className="w-full h-full object-cover"
                            />
                        </div>
                    )}
                    <CardContent className="p-4 bg-muted/30">
                        <p className="text-sm">Ao se inscrever, você terá acesso vitalício a este curso em todos os seus dispositivos.</p>
                    </CardContent>
                </Card>
            </div>
        </div>
        
    </div>
  )
}

    