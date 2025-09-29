
"use client";

import { use, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { ArrowLeft } from "lucide-react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";

type Lesson = {
    title: string;
    description: string;
    videoUrl: string;
}

function EditLessonPageSkeleton() {
    return (
         <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Skeleton className="h-10 w-10" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-7 w-40" />
                </div>
            </div>
             <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                           <Skeleton className="h-6 w-1/3" />
                        </CardHeader>
                        <CardContent className="space-y-4 pt-6">
                            <Skeleton className="h-4 w-24 mb-2" />
                            <Skeleton className="h-10 w-full" />
                             <Skeleton className="h-4 w-24 mb-2 mt-4" />
                            <Skeleton className="h-32 w-full" />
                        </CardContent>
                    </Card>
                </div>
                <div className="lg:col-span-1 space-y-6">
                    <Card>
                         <CardHeader>
                           <Skeleton className="h-6 w-1/2" />
                        </CardHeader>
                        <CardContent className="space-y-4 pt-6">
                            <Skeleton className="aspect-video w-full" />
                            <Skeleton className="h-4 w-24 mb-2" />
                            <Skeleton className="h-10 w-full" />
                        </CardContent>
                    </Card>
                    <Card>
                         <CardHeader>
                           <Skeleton className="h-6 w-1/2" />
                        </CardHeader>
                        <CardContent className="pt-6">
                             <Skeleton className="h-10 w-full" />
                        </CardContent>
                    </Card>
                </div>
            </div>
         </div>
    )
}

function EditLessonForm({ courseId: courseIdParam, lessonId }: { courseId: string, lessonId: string}) {
    const router = useRouter();
    const params = useSearchParams();
    const courseId = params.get('courseId') || courseIdParam;
    const moduleId = params.get('moduleId');
    const { toast } = useToast();

    const [lesson, setLesson] = useState<Lesson | null>(null);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchLessonData = async () => {
            if (!courseId || !moduleId || !lessonId) {
                setError("IDs de curso, módulo ou aula inválidos.");
                setLoading(false);
                return;
            }
            try {
                const lessonRef = doc(db, "courses", courseId, "modules", moduleId, "lessons", lessonId);
                const lessonSnap = await getDoc(lessonRef);
                if (lessonSnap.exists()) {
                    const data = lessonSnap.data();
                    setLesson({
                        title: data.title || "",
                        description: data.description || "",
                        videoUrl: data.videoUrl || "",
                    });
                } else {
                    setError("Aula não encontrada.");
                }
            } catch (err) {
                console.error("Error fetching lesson:", err);
                setError("Falha ao buscar dados da aula.");
            } finally {
                setLoading(false);
            }
        };

        fetchLessonData();
    }, [courseId, moduleId, lessonId]);
    
    const handleSaveChanges = async () => {
        if (!courseId || !moduleId || !lessonId || !lesson) return;

        setIsSaving(true);
        try {
            const lessonRef = doc(db, "courses", courseId, "modules", moduleId, "lessons", lessonId);
            await updateDoc(lessonRef, {
                title: lesson.title,
                description: lesson.description,
                videoUrl: lesson.videoUrl,
            });
            toast({
                title: "Aula salva!",
                description: "As alterações foram salvas com sucesso.",
            });
            router.push(`/admin/courses/${courseId}`);
        } catch (error) {
            console.error("Error saving lesson: ", error);
            toast({
                variant: "destructive",
                title: "Erro ao salvar",
                description: "Não foi possível salvar as alterações.",
            });
        } finally {
            setIsSaving(false);
        }
    }

    if (loading) {
        return <EditLessonPageSkeleton />;
    }

    if (error) {
        return <div className="text-center text-destructive py-10">{error}</div>;
    }

    if (!lesson) {
        return <div className="text-center text-muted-foreground py-10">Aula não encontrada.</div>;
    }

  return (
    <div className="space-y-6">
       <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
                <Link href={courseId ? `/admin/courses/${courseId}` : '/admin/courses'}>
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Voltar</span>
                </Link>
            </Button>
            <div>
                <Breadcrumb className="mb-1">
                    <BreadcrumbList>
                        <BreadcrumbItem>
                        <BreadcrumbLink asChild>
                            <Link href="/admin/courses">Cursos</Link>
                        </BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                        <BreadcrumbLink asChild>
                            <Link href={courseId ? `/admin/courses/${courseId}` : '/admin/courses'}>Editar Curso</Link>
                        </BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                        <BreadcrumbPage>Editar Aula</BreadcrumbPage>
                        </BreadcrumbItem>
                    </BreadcrumbList>
                </Breadcrumb>
                <h1 className="text-2xl font-bold">Editar Aula</h1>
            </div>
       </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Coluna Principal */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Conteúdo da Aula</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div>
                <Label htmlFor="lesson-title">Título da Aula</Label>
                <Input
                  id="lesson-title"
                  value={lesson.title}
                  onChange={(e) => setLesson({...lesson, title: e.target.value})}
                  disabled={isSaving}
                />
              </div>
              <div>
                <Label htmlFor="lesson-description">Descrição</Label>
                <Textarea
                  id="lesson-description"
                  value={lesson.description}
                  onChange={(e) => setLesson({...lesson, description: e.target.value})}
                  rows={8}
                  disabled={isSaving}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Coluna Lateral */}
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Vídeo da Aula</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
               <div className="aspect-video bg-muted rounded-lg flex items-center justify-center overflow-hidden">
                {lesson.videoUrl && (lesson.videoUrl.includes('youtube.com') || lesson.videoUrl.includes('youtu.be')) ? (
                  <iframe
                    className="w-full h-full"
                    src={`https://www.youtube.com/embed/${lesson.videoUrl.split('v=')[1]?.split('&')[0] || lesson.videoUrl.split('/').pop()}`}
                    title="YouTube video player"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    URL inválida ou prévia não disponível
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="video-url">URL do Vídeo (YouTube)</Label>
                <Input
                  id="video-url"
                  placeholder="https://youtube.com/watch?v=..."
                  value={lesson.videoUrl}
                  onChange={(e) => setLesson({...lesson, videoUrl: e.target.value})}
                  disabled={isSaving}
                />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Ações</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <Button className="w-full" onClick={handleSaveChanges} disabled={isSaving}>
                {isSaving ? "Salvando..." : "Salvar Alterações"}
                </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function EditLessonPage({ params }: { params: Promise<{ courseId: string; lessonId: string }> }) {
    const { courseId, lessonId } = use(params);
  // A Suspense boundary is needed to use useSearchParams
  return (
    <Suspense fallback={<EditLessonPageSkeleton />}>
        <EditLessonForm courseId={courseId} lessonId={lessonId}/>
    </Suspense>
  )
}
