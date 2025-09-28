
"use client";

import { use, useCallback, useEffect, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  orderBy,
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
import { CheckCircle2, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { Button } from "@/components/ui/button";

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
  isCompleted?: boolean;
};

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
  const Icon = lesson.isCompleted ? CheckCircle2 : Lock;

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
  activeLesson,
  onLessonClick,
}: {
  modules: Module[];
  activeLesson: string | null;
  onLessonClick: (lessonId: string) => void;
}) {
  return (
    <Card className="h-full rounded-2xl">
      <CardContent className="p-3">
        <Accordion
          type="multiple"
          defaultValue={modules.map((m) => m.id)}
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
                      courseId={module.id}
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

  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeLesson, setActiveLesson] = useState<string | null>(null);

  useEffect(() => {
    const fetchCourseData = async () => {
      if (!courseId) return;

      setLoading(true);
      setError(null);
      try {
        // Fetch course details
        const courseRef = doc(db, "courses", courseId);
        const courseSnap = await getDoc(courseRef);

        if (!courseSnap.exists() || courseSnap.data().status !== "Publicado") {
          setError("Curso não encontrado ou não está disponível.");
          setLoading(false);
          return;
        }

        const courseData = courseSnap.data();
        setCourse({
          id: courseSnap.id,
          title: courseData.title,
          description: courseData.description,
        });

        // Fetch modules and their lessons
        const modulesCollection = collection(db, "courses", courseId, "modules");
        const qModules = query(modulesCollection, orderBy("order"));
        const modulesSnapshot = await getDocs(qModules);

        const modulesList: Module[] = [];
        for (const moduleDoc of modulesSnapshot.docs) {
          const lessonsCollection = collection(moduleDoc.ref, "lessons");
          const qLessons = query(lessonsCollection, orderBy("order"));
          const lessonsSnapshot = await getDocs(qLessons);
          const lessonsList = lessonsSnapshot.docs.map(
            (d) => ({ id: d.id, ...d.data() } as Lesson)
          );

          modulesList.push({
            id: moduleDoc.id,
            ...(moduleDoc.data() as Omit<Module, "id" | "lessons">),
            lessons: lessonsList,
          });
        }
        setModules(modulesList);
        
        // Set the first lesson of the first module as active by default
        if (modulesList.length > 0 && modulesList[0].lessons.length > 0) {
            setActiveLesson(modulesList[0].lessons[0].id);
        }

      } catch (err) {
        console.error("Error fetching course data:", err);
        setError("Falha ao carregar o curso.");
      } finally {
        setLoading(false);
      }
    };

    fetchCourseData();
  }, [courseId]);

  const handleLessonClick = (lessonId: string) => {
    setActiveLesson(lessonId);
  };
  
  const activeLessonData = modules.flatMap(m => m.lessons).find(l => l.id === activeLesson);


  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-5/6" />
          <Skeleton className="aspect-video w-full rounded-2xl" />
        </div>
        <div className="lg:col-span-1">
          <Skeleton className="h-[500px] w-full rounded-2xl" />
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
          activeLesson={activeLesson}
          onLessonClick={handleLessonClick}
        />
      </div>
    </div>
  );
}
