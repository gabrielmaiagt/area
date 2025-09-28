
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
import { MoreHorizontal } from "lucide-react";
import NextImage from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";


type Course = {
    id: string;
    title: string;
    status: "Publicado" | "Rascunho";
    students: number;
    createdAt: string;
    imageId: string;
}

export default function AdminCoursesPage() {
    const [courses, setCourses] = useState<Course[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

     useEffect(() => {
        const fetchCourses = async () => {
            try {
                // Assuming you have a 'courses' collection in Firestore
                const coursesCollection = collection(db, "courses");
                const q = query(coursesCollection, orderBy("createdAt", "desc"));
                const coursesSnapshot = await getDocs(q);
                const coursesList = coursesSnapshot.docs.map(doc => {
                    const data = doc.data();
                    const date = data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt);
                    return {
                        id: doc.id,
                        title: data.title,
                        status: data.status || "Rascunho",
                        students: data.students || 0,
                        createdAt: date.toLocaleDateString('pt-BR'),
                        imageId: data.imageId || "course-react",
                    } as Course;
                });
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

        fetchCourses();
    }, []);


    return (
        <div className="space-y-4">
            <div>
                <h1 className="text-2xl font-bold">Gerenciamento de Cursos</h1>
                <p className="text-muted-foreground">
                    Adicione, edite e gerencie os cursos da plataforma.
                </p>
            </div>

            {error && (
                 <Card className="w-full">
                    <CardHeader>
                        <CardTitle>Erro de Acesso</CardTitle>
                        <CardDescription>Não foi possível carregar a lista de cursos.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-destructive">{error}</p>
                    </CardContent>
                </Card>
            )}

             <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Curso</TableHead>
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
                            Array.from({ length: 3 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <Skeleton className="h-14 w-24 rounded-md hidden sm:block" />
                                            <Skeleton className="h-4 w-48" />
                                        </div>
                                    </TableCell>
                                    <TableCell><Skeleton className="h-6 w-24 rounded-full" /></TableCell>
                                    <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-12" /></TableCell>
                                    <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                                </TableRow>
                            ))
                        ) : (
                            courses.map((course) => {
                                const image = PlaceHolderImages.find(img => img.id === course.imageId);
                                return (
                                    <TableRow key={course.id}>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                {image && (
                                                    <NextImage 
                                                        src={image.imageUrl} 
                                                        alt={image.description}
                                                        width={100}
                                                        height={56}
                                                        className="rounded-md object-cover hidden sm:block"
                                                    />
                                                )}
                                                <span className="font-medium">{course.title}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={course.status === 'Publicado' ? 'default' : 'secondary'} className={course.status === 'Publicado' ? 'bg-green-500/20 text-green-700 border-green-400' : ''}>
                                                {course.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell">{course.students.toLocaleString()}</TableCell>
                                        <TableCell className="hidden lg:table-cell">{course.createdAt}</TableCell>
                                        <TableCell>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button aria-haspopup="true" size="icon" variant="ghost">
                                                        <MoreHorizontal className="h-4 w-4" />
                                                        <span className="sr-only">Alternar menu</span>
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem>Editar</DropdownMenuItem>
                                                    <DropdownMenuItem>Ver Alunos</DropdownMenuItem>
                                                    <DropdownMenuItem className="text-destructive">Excluir</DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>w
                                    </TableRow>
                                );
                            })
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
            </div>
        </div>
    );
}
