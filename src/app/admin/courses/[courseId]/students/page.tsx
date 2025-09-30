
"use client"

import { use, useEffect, useState, useMemo } from "react";
import { db } from "@/lib/firebase";
import { collection, doc, getDoc, getDocs, query, where, updateDoc, arrayUnion, arrayRemove } from "firebase/firestore";
import Link from "next/link";
import { ArrowLeft, PlusCircle, Trash2, UserPlus } from "lucide-react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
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
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

type Course = {
  id: string;
  title: string;
};

type Student = {
    id: string;
    name: string;
    email: string;
    username: string;
    avatarUrl?: string;
}

function AddStudentDialog({ courseId, enrolledStudentIds, onStudentManaged }: { courseId: string, enrolledStudentIds: string[], onStudentManaged: () => void }) {
    const { toast } = useToast();
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<Student[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    
    const handleSearch = async () => {
        if (searchQuery.trim().length < 3) {
            setSearchResults([]);
            return;
        }
        setIsSearching(true);
        try {
            const usersRef = collection(db, "users");
            // This is a simplified search. A more robust solution would use a search service like Algolia.
            const q = query(usersRef, where("name", ">=", searchQuery), where("name", "<=", searchQuery + '\uf8ff'));
            const querySnapshot = await getDocs(q);

            const users = querySnapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() } as Student))
                .filter(user => !enrolledStudentIds.includes(user.id)); // Exclude already enrolled students
                
            setSearchResults(users);
        } catch (error) {
            console.error("Error searching for users:", error);
            toast({ variant: "destructive", title: "Erro na busca", description: "Não foi possível buscar por usuários." });
        } finally {
            setIsSearching(false);
        }
    };
    
    const handleAddStudent = async (studentId: string) => {
        try {
            const userRef = doc(db, "users", studentId);
            await updateDoc(userRef, {
                enrolledCourses: arrayUnion(courseId)
            });
            toast({ title: "Aluno adicionado!", description: "O aluno foi inscrito no curso." });
            onStudentManaged(); // Refresh the main list
            setIsOpen(false); // Close the dialog
            setSearchQuery("");
            setSearchResults([]);
        } catch (error) {
             console.error("Error adding student:", error);
             toast({ variant: "destructive", title: "Erro ao adicionar", description: "Não foi possível inscrever o aluno." });
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button><PlusCircle className="mr-2 h-4 w-4" />Adicionar Aluno</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[480px]">
                <DialogHeader>
                    <DialogTitle>Adicionar Aluno ao Curso</DialogTitle>
                    <DialogDescription>
                        Busque por nome ou email para encontrar e adicionar um novo aluno a este curso.
                    </DialogDescription>
                </DialogHeader>
                <div className="flex gap-2">
                    <Input 
                        placeholder="Buscar por nome..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <Button onClick={handleSearch} disabled={isSearching}>{isSearching ? "Buscando..." : "Buscar"}</Button>
                </div>
                <div className="mt-4 max-h-64 overflow-y-auto space-y-2">
                    {isSearching ? <Skeleton className="h-16 w-full" /> : searchResults.length > 0 ? (
                        searchResults.map(user => (
                            <div key={user.id} className="flex items-center justify-between p-2 rounded-md border">
                                <div className="flex items-center gap-3">
                                    <Avatar>
                                        <AvatarImage src={user.avatarUrl} />
                                        <AvatarFallback>{user.name ? user.name.charAt(0) : 'U'}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-medium">{user.name}</p>
                                        <p className="text-xs text-muted-foreground">{user.email}</p>
                                    </div>
                                </div>
                                <Button size="sm" onClick={() => handleAddStudent(user.id)}>Adicionar</Button>
                            </div>
                        ))
                    ) : (
                        <p className="text-center text-sm text-muted-foreground pt-4">
                            {searchQuery.length > 2 ? "Nenhum usuário encontrado." : "Digite ao menos 3 caracteres para buscar."}
                        </p>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}

function StudentsPageSkeleton() {
    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Skeleton className="h-10 w-10" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-7 w-40" />
                </div>
            </div>
             <Card>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-1/2">Aluno</TableHead>
                            <TableHead>Email</TableHead>
                             <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {Array.from({ length: 3 }).map((_, i) => (
                             <TableRow key={i}>
                                <TableCell>
                                    <div className="flex items-center gap-3">
                                        <Skeleton className="h-10 w-10 rounded-full" />
                                        <Skeleton className="h-4 w-32" />
                                    </div>
                                </TableCell>
                                <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                                <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </Card>
        </div>
    )
}


export default function CourseStudentsPage({ params }: { params: Promise<{ courseId: string }> }) {
    const { courseId } = use(params);
    const [course, setCourse] = useState<Course | null>(null);
    const [students, setStudents] = useState<Student[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();

    const fetchData = async () => {
        if (!courseId) {
            setError("ID de curso inválido.");
            setLoading(false);
            return;
        }

        if (students.length === 0) setLoading(true); // Only show main loader on first fetch
        setError(null);
        try {
            // Fetch Course Details
            const courseRef = doc(db, "courses", courseId);
            const courseSnap = await getDoc(courseRef);
            if (!courseSnap.exists()) {
                throw new Error("Curso não encontrado.");
            }
            setCourse({ id: courseSnap.id, title: courseSnap.data().title });

            // Fetch Students
            const usersRef = collection(db, "users");
            const q = query(usersRef, where("enrolledCourses", "array-contains", courseId));
            const studentsSnapshot = await getDocs(q);
            
            const studentsList = studentsSnapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    name: data.name || "Sem nome",
                    email: data.email,
                    username: data.username,
                    avatarUrl: data.avatarUrl,
                } as Student;
            });
            setStudents(studentsList);
            
        } catch (err: any) {
            console.error("Error fetching course students:", err);
            setError(err.message || "Não foi possível carregar os alunos do curso.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId]);
    
    const handleRemoveStudent = async (student: Student) => {
        try {
            const userRef = doc(db, "users", student.id);
            await updateDoc(userRef, {
                enrolledCourses: arrayRemove(courseId)
            });
            toast({
                title: "Aluno Removido!",
                description: `${student.name} foi removido do curso.`
            });
            fetchData(); // Refresh the list
        } catch (error) {
             console.error("Error removing student:", error);
             toast({ variant: "destructive", title: "Erro ao remover", description: "Não foi possível remover o aluno." });
        }
    }

    if (loading) {
        return <StudentsPageSkeleton />;
    }

    if (error) {
        return <div className="text-center text-destructive py-10">{error}</div>;
    }

    if (!course) {
        return null;
    }


    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4">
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
                                <BreadcrumbItem><BreadcrumbPage>Alunos</BreadcrumbPage></BreadcrumbItem>
                            </BreadcrumbList>
                        </Breadcrumb>
                        <h1 className="text-2xl font-bold">Alunos em: {course.title}</h1>
                    </div>
                </div>
                <AddStudentDialog 
                    courseId={courseId} 
                    enrolledStudentIds={students.map(s => s.id)} 
                    onStudentManaged={fetchData} 
                />
            </div>
            
             <Card>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-1/2">Aluno</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                       {students.length > 0 ? (
                           students.map(student => (
                                <TableRow key={student.id}>
                                    <TableCell>
                                         <Link href={`/${student.username}`} className="flex items-center gap-3 group" target="_blank">
                                            <Avatar>
                                                <AvatarImage src={student.avatarUrl} />
                                                <AvatarFallback>{student.name ? student.name.charAt(0) : 'U'}</AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <p className="font-medium group-hover:underline">{student.name}</p>
                                                <p className="text-xs text-muted-foreground">@{student.username}</p>
                                            </div>
                                        </Link>
                                    </TableCell>
                                    <TableCell>{student.email}</TableCell>
                                    <TableCell className="text-right">
                                         <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10">
                                                    <Trash2 className="h-4 w-4"/>
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Remover Aluno?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        Tem certeza que deseja remover <span className="font-bold">{student.name}</span> do curso "{course.title}"?
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleRemoveStudent(student)} className="bg-destructive hover:bg-destructive/90">Remover</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </TableCell>
                                </TableRow>
                           ))
                       ) : (
                           <TableRow>
                               <TableCell colSpan={3} className="h-24 text-center">
                                   Nenhum aluno inscrito neste curso.
                               </TableCell>
                           </TableRow>
                       )}
                    </TableBody>
                </Table>
            </Card>
        </div>
    );
}

