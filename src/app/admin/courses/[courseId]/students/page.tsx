
"use client"

import { use, useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

    useEffect(() => {
        const fetchData = async () => {
            if (!courseId) {
                setError("ID de curso inválido.");
                setLoading(false);
                return;
            }

            setLoading(true);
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

        fetchData();
    }, [courseId]);
    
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
            
             <Card>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-1/2">Aluno</TableHead>
                            <TableHead>Email</TableHead>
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
                                </TableRow>
                           ))
                       ) : (
                           <TableRow>
                               <TableCell colSpan={2} className="h-24 text-center">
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
