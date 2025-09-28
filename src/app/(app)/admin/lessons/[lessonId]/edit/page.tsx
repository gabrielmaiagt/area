"use client";

import { use, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
import { Upload, ArrowLeft } from "lucide-react";

function EditLessonForm() {
    const params = useSearchParams();
    const courseId = params.get('courseId');
    const moduleId = params.get('moduleId');

    // TODO: Fetch lesson data from Firestore using lessonId and courseId.
    // For now, we'll use placeholder data.

    const breadcrumb = (
    <Breadcrumb className="mb-4">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link href="/admin/courses">Cursos</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link href={`/admin/courses/${courseId}/edit`}>Editar Curso</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Editar Aula</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );

  return (
    <div className="space-y-6">
       <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
                <Link href={`/admin/courses/${courseId}/edit`}>
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Voltar</span>
                </Link>
            </Button>
            <div>
                <h1 className="text-2xl font-bold">Editar Aula</h1>
                <p className="text-muted-foreground">
                Ajuste os detalhes da sua aula.
                </p>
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
                  defaultValue="Introdução ao Componente"
                />
              </div>
              <div>
                <Label htmlFor="lesson-description">Descrição</Label>
                <Textarea
                  id="lesson-description"
                  defaultValue="Nesta aula, vamos explorar os fundamentos dos componentes em React..."
                  rows={8}
                />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Anexos</CardTitle>
              <CardDescription>
                Adicione arquivos de suporte para esta aula.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div className="border-2 border-dashed rounded-xl p-8 text-center text-muted-foreground">
                <p>Arraste e solte arquivos aqui ou</p>
                <Button variant="link" className="p-0 h-auto">
                  clique para fazer upload
                </Button>
              </div>
              {/* Lista de arquivos anexados iria aqui */}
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
              <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                <p className="text-sm text-muted-foreground">
                  Prévia do vídeo
                </p>
              </div>
              <div>
                <Label htmlFor="video-url">URL do Vídeo</Label>
                <Input
                  id="video-url"
                  placeholder="https://youtube.com/watch?v=..."
                />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Ações</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <Button className="w-full">Salvar Alterações</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function EditLessonPage({ params }: { params: { lessonId: string } }) {
  // A Suspense boundary is needed to use useSearchParams
  return (
    <Suspense fallback={<EditLessonPageSkeleton />}>
        <EditLessonForm />
    </Suspense>
  )
}

function EditLessonPageSkeleton() {
    return (
         <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Skeleton className="h-10 w-10" />
                <div className="space-y-2">
                    <Skeleton className="h-7 w-48" />
                    <Skeleton className="h-4 w-64" />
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
                     <Card>
                        <CardHeader>
                           <Skeleton className="h-6 w-1/3" />
                             <Skeleton className="h-4 w-2/3" />
                        </CardHeader>
                        <CardContent className="pt-6">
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
