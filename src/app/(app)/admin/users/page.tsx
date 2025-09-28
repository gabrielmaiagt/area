
"use client"

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { MoreHorizontal } from "lucide-react";
import { PlaceHolderImages } from "@/lib/placeholder-images";

const users = [
    {
        id: "1",
        name: "Jane Doe",
        email: "jane.d@example.com",
        role: "Admin",
        status: "Ativo",
        createdAt: "2023-01-15",
        avatarId: "avatar1"
    },
    {
        id: "2",
        name: "John Smith",
        email: "john.s@example.com",
        role: "Usuário",
        status: "Ativo",
        createdAt: "2023-02-20",
        avatarId: "avatar2"
    },
    {
        id: "3",
        name: "Ana Silva",
        email: "ana.s@example.com",
        role: "Usuário",
        status: "Inativo",
        createdAt: "2023-03-10",
        avatarId: "user-avatar-40"
    },
     {
        id: "4",
        name: "Carlos Pereira",
        email: "carlos.p@example.com",
        role: "Moderador",
        status: "Ativo",
        createdAt: "2023-04-05",
        avatarId: "user-avatar-32"
    },
];


export default function AdminUsersPage() {
    return (
        <div className="space-y-4">
            <div>
                <h1 className="text-2xl font-bold">Gerenciamento de Usuários</h1>
                <p className="text-muted-foreground">
                    Visualize e gerencie os usuários da plataforma.
                </p>
            </div>
            <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Usuário</TableHead>
                            <TableHead className="hidden md:table-cell">Email</TableHead>
                            <TableHead>Função</TableHead>
                            <TableHead className="hidden sm:table-cell">Status</TableHead>
                            <TableHead className="hidden lg:table-cell">Criado em</TableHead>
                            <TableHead>
                                <span className="sr-only">Ações</span>
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {users.map((user) => {
                            const avatar = PlaceHolderImages.find(img => img.id === user.avatarId);
                            return (
                                <TableRow key={user.id}>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <Avatar>
                                                <AvatarImage src={avatar?.imageUrl} />
                                                <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <span className="font-medium">{user.name}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="hidden md:table-cell">{user.email}</TableCell>
                                    <TableCell>
                                        <Badge 
                                            variant={user.role === 'Admin' ? 'destructive' : user.role === 'Moderador' ? 'secondary' : 'outline'}
                                        >
                                            {user.role}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="hidden sm:table-cell">
                                        <Badge variant={user.status === 'Ativo' ? 'default' : 'secondary'} className={user.status === 'Ativo' ? 'bg-green-500/20 text-green-700 border-green-400' : ''}>
                                            {user.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="hidden lg:table-cell">{user.createdAt}</TableCell>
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
                                                <DropdownMenuItem>Excluir</DropdownMenuItem>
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
