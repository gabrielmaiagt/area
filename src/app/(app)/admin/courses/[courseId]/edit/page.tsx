
"use client";

import { use, useCallback, useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import {
  collection,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  query,
  orderBy,
  getDocs,
  serverTimestamp,
  limit,
  deleteDoc,
  writeBatch,
} from "firebase/firestore";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Upload, GripVertical, PlusCircle, Pencil, Trash2, FileVideo, Check, AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import PlaceHolderImages from "@/lib/placeholder-images.json";
import NextImage from "next/image";
import { cn } from "@/lib/utils";

type Course = {
  id: string;
  title: string;
  description: string;
  status: "Publicado" | "Rascunho";
  imageId: string;
};

type Module = {
  id: string;
  title: string;
  order: number;
};

type Lesson = {
  id: string;
  title: string;
  order: number;
};

// Função para deletar uma coleção aninhada (ex: aulas de um módulo)
async function deleteSubcollection(db: any, docPath: string[]) {
    const subcollectionRef = collection(db, ...docPath);
    const snapshot = await getDocs(subcollectionRef);
    const batch = writeBatch(db);
    snapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
    });
    await batch.commit();
}


function AddLessonDialog({
  courseId,
  moduleId,
  onLessonAdded,
}: {
  courseId: string;
  moduleId: string;
  onLessonAdded: () => void;
}) {
  const [title, setTitle] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const handleAddLesson = async () => {
    if (!title.trim()) {
      toast({
        variant: "destructive",
        title: "Campo obrigatório",
        description: "Por favor, preencha o título da aula.",
      });
      return;
    }

    setIsSaving(true);
    try {
      const lessonsCollection = collection(db, "courses", courseId, "modules", moduleId, "lessons");
      const q = query(lessonsCollection, orderBy("order", "desc"), limit(1));
      const lastLessonSnap = await getDocs(q);
      const lastOrder = lastLessonSnap.empty
        ? 0
        : (lastLessonSnap.docs[0].data().order as number) ?? 0;

      await addDoc(lessonsCollection, {
        title,
        order: lastOrder + 1,
        createdAt: serverTimestamp(),
      });

      toast({
        title: "Aula adicionada!",
        description: `A aula "${title}" foi adicionada ao módulo.`,
      });
      onLessonAdded();
      setIsOpen(false);
      setTitle("");
    } catch (error) {
      console.error("Error adding lesson:", error);
      toast({
        variant: "destructive",
        title: "Erro ao adicionar",
        description: "Não foi possível adicionar a aula. Tente novamente.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <PlusCircle className="mr-2 h-4 w-4" />
          Adicionar Aula
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Adicionar Nova Aula</DialogTitle>
          <DialogDescription>Preencha o título da nova aula.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="lesson-title" className="text-right">
              Título
            </Label>
            <Input
              id="lesson-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="col-span-3"
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button onClick={handleAddLesson} disabled={isSaving}>
            {isSaving ? "Salvando..." : "Salvar Aula"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


function AddModuleDialog({
  courseId,
  onModuleAdded,
}: {
  courseId: string;
  onModuleAdded: () => void;
}) {
  const [title, setTitle] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const handleAddModule = async () => {
    if (!title.trim()) {
      toast({
        variant: "destructive",
        title: "Campo obrigatório",
        description: "Por favor, preencha o título do módulo.",
      });
      return;
    }

    setIsSaving(true);
    try {
      const modulesCollection = collection(db, "courses", courseId, "modules");
      const q = query(modulesCollection, orderBy("order", "desc"), limit(1));
      const lastModuleSnap = await getDocs(q);
      const lastOrder = lastModuleSnap.empty
        ? 0
        : (lastModuleSnap.docs[0].data().order as number) ?? 0;

      await addDoc(modulesCollection, {
        title,
        order: lastOrder + 1,
        createdAt: serverTimestamp(),
      });

      toast({
        title: "Módulo adicionado!",
        description: `O módulo "${title}" foi adicionado ao curso.`,
      });
      onModuleAdded();
      setIsOpen(false);
      setTitle("");
    } catch (error) {
      console.error("Error adding module:", error);
      toast({
        variant: "destructive",
        title: "Erro ao adicionar",
        description: "Não foi possível adicionar o módulo. Tente novamente.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <PlusCircle className="mr-2 h-4 w-4" />
          Adicionar Módulo
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Adicionar Novo Módulo</DialogTitle>
          <DialogDescription>Preencha o título do novo módulo.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="title" className="text-right">
              Título
            </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="col-span-3"
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button onClick={handleAddModule} disabled={isSaving}>
            {isSaving ? "Salvando..." : "Salvar Módulo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditModuleDialog({
  courseId,
  module,
  onModuleUpdated,
  isOpen,
  setIsOpen,
}: {
  courseId: string;
  module: Module;
  onModuleUpdated: () => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}) {
  const [title, setTitle] = useState(module.title);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setTitle(module.title);
  }, [module.title]);

  const handleEditModule = async () => {
    if (!title.trim()) {
      toast({
        variant: "destructive",
        title: "Campo obrigatório",
        description: "Por favor, preencha o título do módulo.",
      });
      return;
    }

    setIsSaving(true);
    try {
      const moduleRef = doc(db, "courses", courseId, "modules", module.id);
      await updateDoc(moduleRef, {
        title,
      });

      toast({
        title: "Módulo atualizado!",
        description: `O módulo foi renomeado para "${title}".`,
      });
      onModuleUpdated();
      setIsOpen(false);
    } catch (error) {
      console.error("Error updating module:", error);
      toast({
        variant: "destructive",
        title: "Erro ao atualizar",
        description: "Não foi possível salvar as alterações. Tente novamente.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Editar Módulo</DialogTitle>
          <DialogDescription>Altere o título do módulo.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="edit-title" className="text-right">
              Título
            </Label>
            <Input
              id="edit-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="col-span-3"
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button onClick={handleEditModule} disabled={isSaving}>
            {isSaving ? "Salvando..." : "Salvar Alterações"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LessonItem({ 
    lesson, 
    courseId,
    moduleId,
    onLessonDeleted
 }: { 
    lesson: Lesson, 
    courseId: string, 
    moduleId: string,
    onLessonDeleted: () => void,
}) {
  const { toast } = useToast();

  const handleDelete = async () => {
    try {
        const lessonRef = doc(db, "courses", courseId, "modules", moduleId, "lessons", lesson.id);
        await deleteDoc(lessonRef);
        toast({ title: "Aula excluída!", description: "A aula foi removida com sucesso." });
        onLessonDeleted();
    } catch (error) {
        console.error("Error deleting lesson: ", error);
        toast({ variant: "destructive", title: "Erro ao excluir", description: "Não foi possível remover a aula." });
    }
  }

  return (
    <div className="flex items-center gap-2 rounded-md border bg-background p-2 pr-3">
        <GripVertical className="h-8 w-8 text-muted-foreground/50 cursor-grab p-1" />
        <FileVideo className="h-4 w-4 text-muted-foreground"/>
        <span className="flex-1 text-sm font-medium">{lesson.title}</span>
         <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
            <Link href={`/admin/lessons/${lesson.id}/edit?courseId=${courseId}&moduleId=${moduleId}`}>
                <Pencil className="h-4 w-4" />
                <span className="sr-only">Editar Aula</span>
            </Link>
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive h-7 w-7"
                >
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Excluir Aula</span>
                </Button>
            </AlertDialogTrigger>
             <AlertDialogContent>
                <AlertDialogHeader>
                <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                <AlertDialogDescription>
                    Essa ação não pode ser desfeita. Isso excluirá permanentemente a aula <span className="font-bold">{lesson.title}</span>.
                </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Excluir</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </div>
  );
}

function ModuleItem({
  module,
  courseId,
  onModuleUpdated,
}: {
  module: Module;
  courseId: string;
  onModuleUpdated: () => void;
}) {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loadingLessons, setLoadingLessons] = useState(true);
  const { toast } = useToast();

  const fetchLessons = useCallback(async () => {
    setLoadingLessons(true);
    try {
      const lessonsCollection = collection(db, "courses", courseId, "modules", module.id, "lessons");
      const q = query(lessonsCollection, orderBy("order"));
      const lessonsSnapshot = await getDocs(q);
      const lessonsList = lessonsSnapshot.docs.map(
        (d) =>
          ({
            id: d.id,
            ...(d.data() as Omit<Lesson, "id">),
          } as Lesson)
      );
      setLessons(lessonsList);
    } catch (err) {
      console.error("Error fetching lessons:", err);
    } finally {
      setLoadingLessons(false);
    }
  }, [courseId, module.id]);

  useEffect(() => {
    fetchLessons();
  }, [fetchLessons]);

  const handleDeleteModule = async () => {
      try {
        // Primeiro, deletar a subcoleção de aulas
        await deleteSubcollection(db, ["courses", courseId, "modules", module.id, "lessons"]);
        // Depois, deletar o documento do módulo
        await deleteDoc(doc(db, "courses", courseId, "modules", module.id));
        
        toast({ title: "Módulo excluído!", description: "O módulo e todas as suas aulas foram removidos." });
        onModuleUpdated(); // Re-fetch all modules
    } catch (error) {
        console.error("Error deleting module:", error);
        toast({ variant: "destructive", title: "Erro ao excluir", description: "Não foi possível remover o módulo." });
    }
  }


  return (
    <>
      <AccordionItem value={module.id} className="border-b-0">
        <div className="flex items-center gap-2 rounded-lg border bg-card p-1 pr-3">
          <GripVertical className="h-8 w-8 text-muted-foreground cursor-grab p-1" />
          <AccordionTrigger className="flex-1 text-left font-medium text-base py-2 hover:no-underline">
            {module.title}
          </AccordionTrigger>
          <Button variant="ghost" size="icon" onClick={() => setIsEditOpen(true)}>
            <Pencil className="h-4 w-4" />
            <span className="sr-only">Editar</span>
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:text-destructive"
                >
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Excluir</span>
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                <AlertDialogTitle>Excluir Módulo "{module.title}"?</AlertDialogTitle>
                <AlertDialogDescription>
                    Essa ação não pode ser desfeita. Isso excluirá permanentemente o módulo e <span className="font-bold">TODAS AS AULAS</span> dentro dele.
                </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteModule} className="bg-destructive hover:bg-destructive/90">Excluir Módulo</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        <AccordionContent className="p-4 bg-muted/50 rounded-b-lg">
          <div className="space-y-4">
             {loadingLessons ? (
                <div className="space-y-3 py-4">
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : lessons.length > 0 ? (
                <div className="space-y-3">
                    {lessons.map(lesson => (
                        <LessonItem 
                            key={lesson.id} 
                            lesson={lesson} 
                            courseId={courseId} 
                            moduleId={module.id}
                            onLessonDeleted={fetchLessons}
                        />
                    ))}
                </div>
              ) : (
                 <div className="text-center text-muted-foreground italic py-4">
                    <p>Nenhuma aula adicionada a este módulo.</p>
                </div>
              )}
            
            <AddLessonDialog courseId={courseId} moduleId={module.id} onLessonAdded={fetchLessons} />
          </div>
        </AccordionContent>
      </AccordionItem>
      <EditModuleDialog
        courseId={courseId}
        module={module}
        onModuleUpdated={onModuleUpdated}
        isOpen={isEditOpen}
        setIsOpen={setIsEditOpen}
      />
    </>
  );
}


export default function EditCoursePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = use(params);
  const { toast } = useToast();

  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingModules, setLoadingModules] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCourse = useCallback(async () => {
      if (!courseId) return;

      setLoading(true);
      setError(null);
      try {
        const courseRef = doc(db, "courses", courseId);
        const courseSnap = await getDoc(courseRef);

        if (courseSnap.exists()) {
          const data = courseSnap.data() as Partial<Course>;
          setCourse({
            id: courseSnap.id,
            title: data.title ?? "",
            description: data.description ?? "",
            status: data.status ?? "Rascunho",
            imageId: data.imageId ?? "course-react",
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
  }, [courseId]);

  const fetchModules = useCallback(async () => {
    if (!courseId) return;
    setLoadingModules(true);
    try {
      const modulesCollection = collection(db, "courses", courseId, "modules");
      const q = query(modulesCollection, orderBy("order"));
      const modulesSnapshot = await getDocs(q);
      const modulesList = modulesSnapshot.docs.map(
        (d) =>
          ({
            id: d.id,
            ...(d.data() as Omit<Module, "id">),
          } as Module)
      );
      setModules(modulesList);
    } catch (err) {
      console.error("Error fetching modules:", err);
    } finally {
      setLoadingModules(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchCourse();
    fetchModules();
  }, [fetchCourse, fetchModules]);

  const handleSaveChanges = async () => {
      if(!course) return;
      setIsSaving(true);
      try {
          const courseRef = doc(db, "courses", courseId);
          await updateDoc(courseRef, {
              title: course.title,
              description: course.description,
          });
          toast({
              title: "Curso salvo!",
              description: "As informações básicas do curso foram atualizadas."
          });
      } catch(error) {
          console.error("Error saving course info:", error);
          toast({ variant: "destructive", title: "Erro ao salvar", description: "Não foi possível salvar as informações." });
      } finally {
          setIsSaving(false);
      }
  }

  const handleTogglePublish = async () => {
    if(!course) return;
    setIsSaving(true);
    const newStatus = course.status === "Publicado" ? "Rascunho" : "Publicado";
    try {
        const courseRef = doc(db, "courses", courseId);
        await updateDoc(courseRef, {
            status: newStatus,
        });
        setCourse(prev => prev ? {...prev, status: newStatus} : null);
        toast({
            title: `Curso ${newStatus === "Publicado" ? "publicado" : "movido para rascunho"}!`,
            description: `O curso agora está ${newStatus === "Publicado" ? "visível para os alunos" : "oculto"}.`
        });
    } catch(error) {
        console.error("Error toggling publish status:", error);
        toast({ variant: "destructive", title: "Erro ao publicar", description: "Não foi possível alterar o status do curso." });
    } finally {
        setIsSaving(false);
    }
  }
  
  const handleImageChange = async (imageId: string) => {
    if (!course) return;
     try {
        const courseRef = doc(db, "courses", courseId);
        await updateDoc(courseRef, { imageId });
        setCourse(prev => prev ? {...prev, imageId: imageId} : null);
        toast({ title: "Imagem alterada!" });
    } catch (error) {
         toast({ variant: "destructive", title: "Erro ao alterar imagem." });
    }
  }


  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-6 w-3/4" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-1/4" />
              </CardHeader>
              <CardContent className="space-y-4 pt-6">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-24 w-full" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-1/4" />
              </CardHeader>
              <CardContent className="space-y-4 pt-6">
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
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-1/2" />
              </CardHeader>
              <CardContent className="space-y-4 pt-6">
                <Skeleton className="h-40 w-full" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="text-destructive">{error}</div>;
  }

  if (!course) {
    return null;
  }
  
  const courseImage = PlaceHolderImages.find(img => img.id === course.imageId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Editar Curso</h1>
        <p className="text-muted-foreground">
          Modifique os detalhes do curso, adicione módulos e aulas.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Coluna Principal (Conteúdo) */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Informações Básicas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div>
                <Label htmlFor="course-title">Título do Curso</Label>
                <Input 
                    id="course-title" 
                    value={course.title}
                    onChange={(e) => setCourse({...course, title: e.target.value})}
                    disabled={isSaving}
                />
              </div>
              <div>
                <Label htmlFor="course-description">Descrição</Label>
                <Textarea
                  id="course-description"
                  value={course.description}
                  onChange={(e) => setCourse({...course, description: e.target.value})}
                  rows={5}
                  disabled={isSaving}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="space-y-1.5">
                <CardTitle>Módulos do Curso</CardTitle>
                <CardDescription>
                  Organize o conteúdo do seu curso em módulos.
                </CardDescription>
              </div>
              <AddModuleDialog
                courseId={courseId}
                onModuleAdded={fetchModules}
              />
            </CardHeader>
            <CardContent className="pt-6">
              {loadingModules ? (
                <div className="space-y-3">
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                </div>
              ) : modules.length > 0 ? (
                <Accordion type="multiple" className="w-full space-y-3">
                  {modules.map((module) => (
                    <ModuleItem
                      key={module.id}
                      module={module}
                      courseId={courseId}
                      onModuleUpdated={fetchModules}
                    />
                  ))}
                </Accordion>
              ) : (
                <div className="border-2 border-dashed rounded-xl p-8 text-center text-muted-foreground">
                  <p>Nenhum módulo adicionado ainda.</p>
                  <p className="text-sm">
                    Clique em &quot;Adicionar Módulo&quot; para começar a
                    estruturar seu curso.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Coluna Lateral (Ações e Mídia) */}
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Ações</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col space-y-2 pt-6">
              <Button onClick={handleSaveChanges} disabled={isSaving}>
                {isSaving ? 'Salvando...' : 'Salvar Alterações'}
              </Button>
               <AlertDialog>
                    <AlertDialogTrigger asChild>
                         <Button variant={course.status === 'Publicado' ? "destructive" : "secondary"} disabled={isSaving}>
                            {course.status === 'Publicado' ? (
                                <>
                                    <AlertTriangle className="mr-2 h-4 w-4" />
                                    Despublicar Curso
                                </>
                            ): (
                                 <>
                                    <Check className="mr-2 h-4 w-4" />
                                    Publicar Curso
                                </>
                            )}
                         </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                            <AlertDialogDescription>
                                {course.status === "Publicado" ? "Isso tornará o curso um rascunho e os alunos não poderão mais acessá-lo." : "Isso tornará o curso público e visível para todos os alunos."}
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleTogglePublish} className={cn(course.status === 'Publicado' && "bg-destructive hover:bg-destructive/90")}>
                                {course.status === "Publicado" ? "Sim, despublicar" : "Sim, publicar"}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Imagem de Capa</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div className="aspect-video bg-muted rounded-lg flex items-center justify-center overflow-hidden">
                {courseImage ? (
                    <NextImage src={courseImage.imageUrl} alt={courseImage.description} width={300} height={169} className="object-cover" />
                ): (
                    <p className="text-sm text-muted-foreground">Prévia da imagem</p>
                )}
              </div>
               <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline" className="w-full">
                            <Upload className="mr-2 h-4 w-4" />
                            Alterar Imagem
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-4xl">
                        <DialogHeader>
                            <DialogTitle>Selecionar Imagem</DialogTitle>
                            <DialogDescription>Escolha uma nova imagem de capa para o seu curso.</DialogDescription>
                        </DialogHeader>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-4 max-h-[60vh] overflow-y-auto">
                            {PlaceHolderImages.filter(img => img.id.startsWith("course-")).map(image => (
                                <DialogClose key={image.id} asChild>
                                    <button onClick={() => handleImageChange(image.id)} className="relative aspect-video rounded-lg overflow-hidden group focus:ring-2 focus:ring-primary focus:outline-none">
                                        <NextImage src={image.imageUrl} alt={image.description} fill className="object-cover transition-transform group-hover:scale-105" />
                                        {course.imageId === image.id && (
                                            <div className="absolute inset-0 bg-primary/70 flex items-center justify-center">
                                                <Check className="h-8 w-8 text-primary-foreground" />
                                            </div>
                                        )}
                                    </button>
                                </DialogClose>
                            ))}
                        </div>
                    </DialogContent>
                </Dialog>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

    
    