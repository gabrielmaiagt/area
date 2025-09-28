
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

const courses = [
    {
        id: "1",
        title: "Introdução ao React com Next.js",
        status: "Publicado",
        students: 1250,
        createdAt: "2023-10-01",
        imageId: "course-react",
    },
    {
        id: "2",
        title: "Dominando Firebase para Web",
        status: "Rascunho",
        students: 0,
        createdAt: "2024-08-15",
        imageId: "post1",
    },
    {
        id: "3",
        title: "Design de UI/UX Moderno com Figma",
        status: "Publicado",
        students: 830,
        createdAt: "2023-05-20",
        imageId: "promo-banner",
    },
];

export default function AdminCoursesPage() {
    return (
        <div className="space-y-4">
            <div>
                <h1 className="text-2xl font-bold">Gerenciamento de Cursos</h1>
                <p className="text-muted-foreground">
                    Adicione, edite e gerencie os cursos da plataforma.
                </p>
            </div>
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
                        {courses.map((course) => {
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
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
