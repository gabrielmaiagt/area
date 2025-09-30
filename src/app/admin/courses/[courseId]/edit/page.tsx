
"use client";

import { use, useEffect, useState, useOptimistic } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogClose,
} from "@/components/ui/dialog";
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

import { ArrowLeft, Edit, PlusCircle, Trash2 } from "lucide-react";
import { collection, doc, getDoc, updateDoc, getDocs, query, orderBy, addDoc, deleteDoc, runTransaction } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

type Course = {
  id: string;
  title: string;
  description: string;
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
};

function EditCoursePageSkeleton() {
    return (
        <div className="space-y-6">
            <Skeleton className="h-9 w-1/2" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardHeader><Skeleton className="h-7 w-1/3" /></CardHeader>
                        <CardContent className="space-y-6 pt-6">
                             <div><Skeleton className="h-4 w-24 mb-2" /><Skeleton className="h-10 w-full" /></div>
                             <div><Skeleton className="h-4 w-24 mb-2" /><Skeleton className="h-24 w-full" /></div>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <Skeleton className="h-7 w-1/4" />
                            <Skeleton className="h-10 w-32" />
                        </CardHeader>
                        <CardContent><Skeleton className="h-20 w-full" /></CardContent>
                    </Card>
                </div>
                <div className="lg:col-span-1 space-y-6">
                     <Card>
                        <CardHeader><Skeleton className="h-7 w-1/2" /></CardHeader>
                        <CardContent className="space-y-4 pt-6">
                             <div><Skeleton className="h-4 w-24 mb-2" /><Skeleton className="h-10 w-full" /></div>
                             <Button disabled className="w-full">Salvar</Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}

function AddItemDialog({ parentId, parentType, onAdded }: { parentId: string, parentType: 'course' | 'module', onAdded: () => void }) {
    const [title, setTitle] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();
    const itemType = parentType === 'course' ? 'Módulo' : 'Aula';

    const handleAddItem = async () => {
        if (!title.trim()) {
            toast({ variant: "destructive", title: "O título é obrigatório." });
            return;
        }

        setIsSaving(true);
        let collectionPath: string;
        if(parentType === 'course') {
            collectionPath = `courses/${parentId}/modules`;
        } else {
            // This case requires courseId to be known
            // We'd need to pass it down if we use this for lessons.
            // For now, let's assume we pass courseId and moduleId for lessons.
             toast({variant: "destructive", title: "Funcionalidade de aula não totalmente implementada."});
             setIsSaving(false);
             return;
        }

        try {
            const parentCollectionRef = collection(db, collectionPath);
            const snapshot = await getDocs(query(parentCollectionRef));
            const newOrder = snapshot.size;

            await addDoc(parentCollectionRef, {
                title: title.trim(),
                order: newOrder
            });

            toast({ title: `${itemType} adicionado com sucesso!` });
            onAdded();
            setIsOpen(false);
            setTitle("");
        } catch (error) {
            console.error(`Error adding ${itemType}:`, error);
            toast({ variant: "destructive", title: `Erro ao adicionar ${itemType}.` });
        } finally {
            setIsSaving(false);
        }
    }

    return (
         <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm"><PlusCircle className="mr-2 h-4 w-4"/> Adicionar {itemType}</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Adicionar Novo {itemType}</DialogTitle>
                </DialogHeader>
                <div className="py-4">
                     <Label htmlFor="item-title">Título do {itemType}</Label>
                     <Input id="item-title" value={title} onChange={e => setTitle(e.target.value)} />
                </div>
                <DialogFooter>
                    <DialogClose asChild><Button variant="ghost">Cancelar</Button></DialogClose>
                    <Button onClick={handleAddItem} disabled={isSaving}>
                        {isSaving ? "Salvando..." : `Salvar ${itemType}`}
                    </Button>
                </DialogFooter>
            </DialogContent>
    )
}

function AddLessonDialog({ courseId, moduleId, onAdded }: { courseId: string; moduleId: string; onAdded: () => void }) {
    const [title, setTitle] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const handleAddLesson = async () => {
        if (!title.trim()) {
            toast({ variant: "destructive", title: "O título é obrigatório." });
            return;
        }

        setIsSaving(true);
        try {
            const lessonsCollectionRef = collection(db, "courses", courseId, "modules", moduleId, "lessons");
            const snapshot = await getDocs(query(lessonsCollectionRef));
            const newOrder = snapshot.size;

            await addDoc(lessonsCollectionRef, {
                title: title.trim(),
                order: newOrder,
                description: "",
                videoUrl: ""
            });

            toast({ title: "Aula adicionada com sucesso!" });
            onAdded();
            setIsOpen(false);
            setTitle("");
        } catch (error) {
            console.error("Error adding lesson:", error);
            toast({ variant: "destructive", title: "Erro ao adicionar aula." });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-8">
                    <PlusCircle className="mr-2 h-4 w-4" /> Adicionar Aula
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Adicionar Nova Aula</DialogTitle>
                </DialogHeader>
                <div className="py-4">
                    <Label htmlFor="lesson-title">Título da Aula</Label>
                    <Input id="lesson-title" value={title} onChange={(e) => setTitle(e.target.value)} />
                </div>
                <DialogFooter>
                    <DialogClose asChild><Button variant="ghost">Cancelar</Button></DialogClose>
                    <Button onClick={handleAddLesson} disabled={isSaving}>{isSaving ? "Salvando..." : "Salvar Aula"}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}


export default function EditCoursePage({ params }: { params: Promise<{ courseId: string }> }) {
    const { courseId } = use(params);
    const router = useRouter();
    const { toast } = useToast();

    const [course, setCourse] = useState<Course | null>(null);
    const [modules, setModules] = useState<Module[]>([]);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    
    const fetchCourseData = async () => {
        if (!courseId) {
            setError("ID de curso inválido.");
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const courseRef = doc(db, "courses", courseId);
            const courseSnap = await getDoc(courseRef);

            if (!courseSnap.exists()) {
                throw new Error("Curso não encontrado.");
            }
            const courseData = courseSnap.data();
            setCourse({
                id: courseSnap.id,
                title: courseData.title || "",
                description: courseData.description || "",
                status: courseData.status || "Rascunho",
            });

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

        } catch (err: any) {
            console.error("Error fetching course data:", err);
            setError(err.message || "Falha ao buscar dados do curso.");
        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        fetchCourseData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId]);

    const handleSaveChanges = async () => {
        if (!course) return;
        setIsSaving(true);
        try {
            const courseRef = doc(db, "courses", courseId);
            await updateDoc(courseRef, {
                title: course.title,
                description: course.description,
                status: course.status,
            });
            toast({ title: "Curso salvo!", description: "As alterações foram salvas com sucesso." });
        } catch (error) {
            console.error("Error saving course: ", error);
            toast({ variant: "destructive", title: "Erro ao salvar", description: "Não foi possível salvar as alterações." });
        } finally {
            setIsSaving(false);
        }
    };
    
    const handleDelete = async (type: 'module' | 'lesson', ids: {moduleId: string, lessonId?: string}) => {
         try {
             let itemRef;
             if (type === 'module') {
                 itemRef = doc(db, "courses", courseId, "modules", ids.moduleId);
                 // Firestore doesn't support deleting collections from client. This needs a Cloud Function.
                 // We will delete the module doc, but lessons will be orphaned.
                 toast({variant: "destructive", title:"Módulos com aulas não podem ser excluídos diretamente", description: "Exclua as aulas primeiro."});
                 const lessonsRef = collection(itemRef, "lessons");
                 const lessonsSnap = await getDocs(query(lessonsRef, limit(1)));
                 if (!lessonsSnap.empty) {
                     return;
                 }

             } else if (type === 'lesson' && ids.lessonId) {
                 itemRef = doc(db, "courses", courseId, "modules", ids.moduleId, "lessons", ids.lessonId);
             } else {
                 return;
             }
            
             await deleteDoc(itemRef);
             toast({title: "Item excluído com sucesso"});
             fetchCourseData();

         } catch (error) {
             console.error("Error deleting item:", error);
             toast({variant: "destructive", title: "Erro ao excluir"});
         }
    }


    if (loading) {
        return <EditCoursePageSkeleton />;
    }

    if (error) {
        return <div className="text-center text-destructive py-10">{error}</div>;
    }

    if (!course) {
        return null;
    }


  return (
    <div className="space-y-6">
       <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" asChild>
                <Link href='/admin/courses'>
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Voltar</span>
                </Link>
            </Button>
            <div>
                <Breadcrumb className="mb-1">
                    <BreadcrumbList>
                        <BreadcrumbItem><BreadcrumbLink asChild><Link href="/admin/courses">Cursos</Link></BreadcrumbLink></BreadcrumbItem>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem><BreadcrumbPage>Editar Curso</BreadcrumbPage></BreadcrumbItem>
                    </BreadcrumbList>
                </Breadcrumb>
                <h1 className="text-2xl font-bold">{course.title}</h1>
            </div>
       </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Coluna Principal */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Detalhes do Curso</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div>
                <Label htmlFor="course-title">Título do Curso</Label>
                <Input id="course-title" value={course.title} onChange={(e) => setCourse({...course, title: e.target.value})} disabled={isSaving} />
              </div>
              <div>
                <Label htmlFor="course-description">Descrição</Label>
                <Textarea id="course-description" value={course.description} onChange={(e) => setCourse({...course, description: e.target.value})} rows={5} disabled={isSaving} />
              </div>
            </CardContent>
          </Card>
          
           <Card>
            <CardHeader className="flex-row flex justify-between items-center">
              <CardTitle>Estrutura do Curso</CardTitle>
               <AddItemDialog parentId={course.id} parentType="course" onAdded={fetchCourseData} />
            </CardHeader>
            <CardContent>
                {modules.length > 0 ? (
                    <Accordion type="multiple" className="w-full">
                        {modules.map(module => (
                            <AccordionItem key={module.id} value={module.id}>
                                <AccordionTrigger className="font-semibold text-base hover:no-underline">
                                    <div className="flex items-center gap-2">
                                         {module.title}
                                         <AlertDialog>
                                            <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-6 w-6"><Trash2 className="h-4 w-4 text-destructive/70" /></Button></AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader><AlertDialogTitle>Excluir Módulo?</AlertDialogTitle></AlertDialogHeader>
                                                <AlertDialogDescription>Isso excluirá o módulo "{module.title}". Esta ação não pode ser desfeita.</AlertDialogDescription>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDelete('module', {moduleId: module.id})} className="bg-destructive hover:bg-destructive/90">Excluir</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent>
                                    <div className="space-y-2 pl-4">
                                        {module.lessons.map(lesson => (
                                            <div key={lesson.id} className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50">
                                                <span>{lesson.title}</span>
                                                <div className="flex items-center gap-1">
                                                    <Button asChild variant="outline" size="icon" className="h-7 w-7"><Link href={`/admin/lessons/${lesson.id}/edit?courseId=${courseId}&moduleId=${module.id}`}><Edit className="h-4 w-4"/></Link></Button>
                                                     <AlertDialog>
                                                        <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7"><Trash2 className="h-4 w-4 text-destructive/70" /></Button></AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader><AlertDialogTitle>Excluir Aula?</AlertDialogTitle></AlertDialogHeader>
                                                            <AlertDialogDescription>Isso excluirá a aula "{lesson.title}".</AlertDialogDescription>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                                <AlertDialogAction onClick={() => handleDelete('lesson', {moduleId: module.id, lessonId: lesson.id})} className="bg-destructive hover:bg-destructive/90">Excluir</AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </div>
                                        ))}
                                         {module.lessons.length === 0 && <p className="text-sm text-muted-foreground p-2">Nenhuma aula neste módulo.</p>}
                                        <div className="pt-2">
                                             <AddLessonDialog courseId={courseId} moduleId={module.id} onAdded={fetchCourseData} />
                                        </div>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                ) : (
                    <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
                        <p>Nenhum módulo adicionado a este curso ainda.</p>
                    </div>
                )}
            </CardContent>
          </Card>
        </div>

        {/* Coluna Lateral */}
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Publicação</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
               <div>
                <Label htmlFor="status">Status do Curso</Label>
                 <Select
                    value={course.status}
                    onValueChange={(value: "Publicado" | "Rascunho") => setCourse({...course, status: value})}
                    disabled={isSaving}
                    >
                    <SelectTrigger id="status">
                        <SelectValue placeholder="Selecione o status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Publicado">Publicado</SelectItem>
                        <SelectItem value="Rascunho">Rascunho</SelectItem>
                    </SelectContent>
                </Select>
                 <p className="text-xs text-muted-foreground mt-2">
                    'Publicado' torna o curso visível para os alunos. 'Rascunho' o oculta.
                </p>
              </div>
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

    