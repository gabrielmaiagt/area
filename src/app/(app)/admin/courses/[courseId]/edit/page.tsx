
"use client"

import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Upload, Film, Trash2, PlusCircle } from "lucide-react";

type Course = {
    id: string;
    title: string;
    description: string;
    status: "Publicado" | "Rascunho";
    imageId: string;
}

export default function EditCoursePage({ params }: { params: { courseId: string } }) {
    const [course, setCourse] = useState<Course | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const courseId = params.courseId;
        if (!courseId) return;

        const fetchCourse = async () => {
            try {
                const courseRef = doc(db, "courses", courseId);
                const courseSnap = await getDoc(courseRef);

                if (courseSnap.exists()) {
                    const data = courseSnap.data();
                    setCourse({
                        id: courseSnap.id,
                        title: data.title || "",
                        description: data.description || "",
                        status: data.status || "Rascunho",
                        imageId: data.imageId || "course-react",
                    });
                } else {
                    setError("Curso não encontrado.");
                }
            } catch (err) {
                console.error("Error fetching course:", err);
                setError("Falha ao buscar dados do curso.");
            } finally {
                setLoading(false);
            }
        };

        fetchCourse();
    }, [params.courseId]);

    if (loading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-6 w-3/4" />
                <div className="grid grid-cols-3 gap-8">
                    <div className="col-span-2 space-y-6">
                        <Card>
                            <CardHeader><Skeleton className="h-6 w-1/4" /></CardHeader>
                            <CardContent className="space-y-4">
                                <Skeleton className="h-10 w-full" />
                                <Skeleton className="h-24 w-full" />
                            </CardContent>
                        </Card>
                         <Card>
                            <CardHeader><Skeleton className="h-6 w-1/4" /></CardHeader>
                            <CardContent className="space-y-4">
                               <Skeleton className="h-32 w-full" />
                            </CardContent>
                        </Card>
                    </div>
                    <div className="col-span-1 space-y-6">
                        <Card>
                             <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
                            <CardContent className="space-y-4">
                               <Skeleton className="h-40 w-full" />
                               <Skeleton className="h-10 w-full" />
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        )
    }

    if (error) {
        return <div className="text-destructive">{error}</div>;
    }

    if (!course) {
        return null;
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold">Editar Curso</h1>
                <p className="text-muted-foreground">Modifique os detalhes do curso, adicione módulos e aulas.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Coluna Principal (Conteúdo) */}
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Informações Básicas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <Label htmlFor="course-title">Título do Curso</Label>
                                <Input id="course-title" defaultValue={course.title} />
                            </div>
                            <div>
                                <Label htmlFor="course-description">Descrição</Label>
                                <Textarea id="course-description" defaultValue={course.description} rows={5} />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Módulos do Curso</CardTitle>
                            <Button variant="outline" size="sm">
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Adicionar Módulo
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <div className="border-2 border-dashed rounded-xl p-8 text-center text-muted-foreground">
                                <p>Nenhum módulo adicionado ainda.</p>
                                <p className="text-sm">Clique em "Adicionar Módulo" para começar a estruturar seu curso.</p>
                            </div>
                            {/* TODO: Listar, criar, editar e apagar módulos aqui */}
                        </CardContent>
                    </Card>
                </div>

                {/* Coluna Lateral (Ações e Mídia) */}
                <div className="lg:col-span-1 space-y-6">
                    <Card>
                        <CardHeader>
                             <CardTitle>Ações</CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col space-y-2">
                           <Button>Salvar Alterações</Button>
                           <Button variant="secondary">Publicar Curso</Button>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle>Imagem de Capa</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                           <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                             <p className="text-sm text-muted-foreground">Prévia da imagem</p>
                           </div>
                           <Button variant="outline" className="w-full">
                                <Upload className="mr-2 h-4 w-4" />
                                Alterar Imagem
                           </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
