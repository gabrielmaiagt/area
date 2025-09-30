
"use client"

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, PlusCircle, Users } from "lucide-react";
import NextImage from "next/image";
import PlaceHolderImages from "@/lib/placeholder-images.json";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, getDocs, orderBy, query, addDoc, deleteDoc, doc, writeBatch, where, getCountFromServer } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose
} from "@/components/ui/dialog"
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

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type Course = {
    id: string;
    title: string;
    status: "Publicado" | "Rascunho";
    students: number;
    createdAt: string;
    imageId: string;
    description: string;
}

// Função para deletar um curso e todas as suas subcoleções aninhadas
async function deleteCourseAndSubcollections(courseId: string) {
    const courseRef = doc(db, "courses", courseId);

    // 1. Obter todos os módulos do curso
    const modulesRef = collection(courseRef, "modules");
    const modulesSnapshot = await getDocs(modulesRef);

    for (const moduleDoc of modulesSnapshot.docs) {
        // 2. Para cada módulo, obter e deletar todas as aulas
        const lessonsRef = collection(moduleDoc.ref, "lessons");
        const lessonsSnapshot = await getDocs(lessonsRef);
        
        if (!lessonsSnapshot.empty) {
            const lessonsBatch = writeBatch(db);
            lessonsSnapshot.forEach(lessonDoc => {
                lessonsBatch.delete(lessonDoc.ref);
            });
            await lessonsBatch.commit();
        }
        
        // 3. Deletar o módulo após deletar suas aulas
        await deleteDoc(moduleDoc.ref);
    }

    // 4. Finalmente, deletar o curso
    await deleteDoc(courseRef);
}


function AddCourseDialog({ onCourseAdded }: { onCourseAdded: () => void }) {
    const [title, setTitle] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const handleAddCourse = async () => {
        if (!title) {
            toast({
                variant: "destructive",
                title: "Campo obrigatório",
                description: "Por favor, preencha o título do curso.",
            });
            return;
        }

        setIsSaving(true);
        try {
            await addDoc(collection(db, "courses"), {
                title,
                description: "Adicione uma descrição detalhada para o seu curso.",
                status: "Rascunho",
                createdAt: new Date().toISOString(),
                imageId: "course-react"
            });
            toast({
                title: "Curso adicionado!",
                description: `O curso "${title}" foi criado como rascunho.`,
            });
            onCourseAdded();
            setIsOpen(false);
            setTitle("");
        } catch (error) {
            console.error("Error adding course:", error);
            toast({
                variant: "destructive",
                title: "Erro ao adicionar",
                description: "Não foi possível adicionar o curso. Tente novamente.",
            });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Adicionar Curso
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Adicionar Novo Curso</DialogTitle>
                    <DialogDescription>
                        Preencha o título do novo curso. Outros detalhes poderão ser adicionados depois.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="title" className="text-right">
                            Título
                        </Label>
                        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} className="col-span-3" />
                    </div>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Cancelar</Button>
                    </DialogClose>
                    <Button onClick={handleAddCourse} disabled={isSaving}>
                        {isSaving ? "Salvando..." : "Salvar Curso"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function CourseRow({ course, onDelete }: { course: Course, onDelete: (id: string) => void }) {
    const image = PlaceHolderImages.find(img => img.id === course.imageId);
    return (
        <TableRow>
            <TableCell>
                <div className="flex items-center gap-4">
                    {image && (
                        <NextImage 
                            src={image.imageUrl} 
                            alt={image.description}
                            width={120}
                            height={68}
                            className="rounded-md object-cover hidden sm:block aspect-video"
                        />
                    )}
                    <div className="space-y-1">
                        <Link href={`/admin/courses/${course.id}/edit`} className="font-semibold hover:underline">{course.title}</Link>
                        <p className="text-xs text-muted-foreground hidden lg:block line-clamp-2">{course.description}</p>
                    </div>
                </div>
            </TableCell>
            <TableCell>
                <Badge 
                    variant={course.status === 'Publicado' ? 'default' : 'secondary'} 
                    className={cn(
                        course.status === 'Publicado' && 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/40 dark:text-green-300 dark:border-green-700',
                        course.status === 'Rascunho' && 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-700'
                    )}
                >
                    {course.status}
                </Badge>
            </TableCell>
            <TableCell className="hidden md:table-cell">{course.students.toLocaleString()}</TableCell>
            <TableCell className="hidden lg:table-cell">{course.createdAt}</TableCell>
            <TableCell>
                <AlertDialog>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button aria-haspopup="true" size="icon" variant="ghost">
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Alternar menu</span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                                <Link href={`/admin/courses/${course.id}/edit`}>Editar</Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                                <Link href={`/admin/courses/${course.id}/students`}>Ver Alunos</Link>
                            </DropdownMenuItem>
                             <AlertDialogTrigger asChild>
                                <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive">Excluir</DropdownMenuItem>
                            </AlertDialogTrigger>
                        </DropdownMenuContent>
                    </DropdownMenu>
                     <AlertDialogContent>
                        <AlertDialogHeader>
                        <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Essa ação não pode ser desfeita. Isso excluirá permanentemente o curso <span className="font-bold">{course.title}</span> e todos os seus módulos e aulas.
                        </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => onDelete(course.id)} className="bg-destructive hover:bg-destructive/90">Excluir</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </TableCell>
        </TableRow>
    );
}

function CourseRowSkeleton() {
    return (
        <TableRow>
            <TableCell>
                <div className="flex items-center gap-4">
                    <Skeleton className="h-[68px] w-[120px] rounded-md hidden sm:block" />
                    <div className="space-y-2">
                        <Skeleton className="h-5 w-48" />
                        <Skeleton className="h-4 w-64 hidden lg:block" />
                    </div>
                </div>
            </TableCell>
            <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
            <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-12" /></TableCell>
            <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
            <TableCell><Skeleton className="h-8 w-8" /></TableCell>
        </TableRow>
    )
}

export default function AdminCoursesPage() {
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();

    const fetchCourses = async () => {
        setLoading(true);
        try {
            const coursesCollection = collection(db, "courses");
            const q = query(coursesCollection, orderBy("createdAt", "desc"));
            const coursesSnapshot = await getDocs(q);

            const coursesListPromises = coursesSnapshot.docs.map(async (courseDoc) => {
                const data = courseDoc.data();
                const date = data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt);
                
                // Get student count for each course
                const usersRef = collection(db, "users");
                const studentsQuery = query(usersRef, where("enrolledCourses", "array-contains", courseDoc.id));
                const studentsSnapshot = await getCountFromServer(studentsQuery);
                const studentCount = studentsSnapshot.data().count;

                return {
                    id: courseDoc.id,
                    title: data.title,
                    description: data.description,
                    status: data.status || "Rascunho",
                    students: studentCount,
                    createdAt: date.toLocaleDateString('pt-BR'),
                    imageId: data.imageId || "course-react",
                } as Course;
            });
            
            const coursesList = await Promise.all(coursesListPromises);
            setCourses(coursesList);
        } catch (err) {
             console.error("Error fetching courses:", err);
            if (err instanceof Error && 'code' in err && (err as any).code === 'permission-denied') {
                setError("Permissão negada. Verifique as regras de segurança do Firestore para a coleção 'courses'.");
            } else if (err instanceof Error && 'code' in err && (err as any).code === 'failed-precondition') {
                setError("A consulta requer um índice. Por favor, crie o índice no Firestore.");
            }
            else {
                setError("Falha ao buscar cursos. A coleção 'courses' pode não existir.");
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCourses();
    }, []);

    const handleDeleteCourse = async (courseId: string) => {
        try {
            await deleteCourseAndSubcollections(courseId);
            toast({
                title: "Curso excluído!",
                description: "O curso e todo o seu conteúdo foram removidos com sucesso.",
            });
            fetchCourses(); // Refresh the list
        } catch (error) {
            console.error("Error deleting course:", error);
            toast({
                variant: "destructive",
                title: "Erro ao excluir",
                description: "Não foi possível remover o curso e seu conteúdo. Tente novamente.",
            });
        }
    };

    return (
        <div className="space-y-6">
             <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold">Gerenciamento de Cursos</h1>
                    <p className="text-muted-foreground">
                        Adicione, edite e gerencie os cursos da plataforma.
                    </p>
                </div>
                <AddCourseDialog onCourseAdded={fetchCourses} />
            </div>

            {error && (
                 <Card className="w-full bg-destructive/10 border-destructive/30">
                    <CardHeader>
                        <CardTitle className="text-destructive">Erro de Acesso</CardTitle>
                        <CardDescription className="text-destructive/90">Não foi possível carregar la lista de cursos.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-destructive">{error}</p>
                    </CardContent>
                </Card>
            )}

             <Card>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[50%]">Curso</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="hidden md:table-cell">Alunos</TableHead>
                            <TableHead className="hidden lg:table-cell">Criado em</TableHead>
                            <TableHead>
                                <span className="sr-only">Ações</span>
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            Array.from({ length: 3 }).map((_, i) => <CourseRowSkeleton key={i} />)
                        ) : (
                            courses.map((course) => (
                                <CourseRow key={course.id} course={course} onDelete={handleDeleteCourse} />
                            ))
                        )}
                        {!loading && courses.length === 0 && !error && (
                            <TableRow>
                                <TableCell colSpan={5} className="h-24 text-center">
                                    Nenhum curso encontrado.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </Card>
        </div>
    );
}

    