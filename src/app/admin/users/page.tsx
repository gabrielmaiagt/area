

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
import { MoreHorizontal, PlusCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, getDocs, orderBy, query, addDoc, deleteDoc, doc, updateDoc, where, writeBatch } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import Link from "next/link";

type User = {
    id: string;
    name: string;
    username: string;
    email: string;
    role: "Admin" | "Usuário" | "Moderador";
    status: "Ativo" | "Inativo";
    createdAt: string;
    avatarUrl?: string;
    password?: string;
}

function AddUserDialog({ onUserAdded }: { onUserAdded: () => void }) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    // In a real app, this would call a secure backend endpoint
    const handleAddUser = async () => {
        if (!name || !email || !password) {
            toast({
                variant: "destructive",
                title: "Campos obrigatórios",
                description: "Por favor, preencha todos os campos.",
            });
            return;
        }

        setIsSaving(true);
        try {
            // This is a placeholder for a secure user creation flow
            // In a real app, you would call a server-side function/API route
            // that uses the Firebase Admin SDK to create a user in Auth
            // and then creates the corresponding doc in Firestore.
            await addDoc(collection(db, "users"), {
                name,
                email,
                username: email.split('@')[0], // Simple username generation
                // NEVER store passwords in plain text in Firestore.
                // This is a placeholder for UI demonstration ONLY.
                password: password,
                role: "Usuário",
                status: "Ativo",
                createdAt: new Date().toISOString(),
                avatarUrl: null,
            });
            toast({
                title: "Usuário adicionado!",
                description: `${name} foi adicionado com sucesso.`,
            });
            onUserAdded();
            setIsOpen(false);
            setName("");
            setEmail("");
            setPassword("");
        } catch (error) {
            console.error("Error adding user:", error);
            toast({
                variant: "destructive",
                title: "Erro ao adicionar",
                description: "Não foi possível adicionar o usuário. Tente novamente.",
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
                    Adicionar Usuário
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Adicionar Novo Usuário</DialogTitle>
                    <DialogDescription>
                        Preencha os detalhes abaixo para criar uma nova conta de usuário.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="name" className="text-right">
                            Nome
                        </Label>
                        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="col-span-3" />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="email" className="text-right">
                            Email
                        </Label>
                        <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="col-span-3" />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="password" className="text-right">
                            Senha
                        </Label>
                        <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="col-span-3" />
                    </div>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Cancelar</Button>
                    </DialogClose>
                    <Button onClick={handleAddUser} disabled={isSaving}>
                        {isSaving ? "Salvando..." : "Salvar Usuário"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function EditUserDialog({ user, onUserUpdated, isOpen, setIsOpen }: { user: User; onUserUpdated: () => void; isOpen: boolean; setIsOpen: (isOpen: boolean) => void; }) {
    const [name, setName] = useState(user.name);
    const [username, setUsername] = useState(user.username);
    const [email, setEmail] = useState(user.email);
    const [password, setPassword] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        if (isOpen) {
            setName(user.name);
            setUsername(user.username);
            setEmail(user.email);
            setPassword(""); // Clear password field for security
        }
    }, [user, isOpen]);

    const handleEditUser = async () => {
        if (!name || !username || !email) {
            toast({ variant: "destructive", title: "Campos obrigatórios", description: "Nome, usuário e e-mail não podem ficar em branco." });
            return;
        }

        setIsSaving(true);
        try {
            const userRef = doc(db, "users", user.id);
            
            const dataToUpdate: {name: string, username: string, email: string, password?: string} = {
                name,
                username,
                email,
            };

            if (password) {
                // WARNING: Storing passwords in plaintext is insecure.
                // This should be handled by a secure authentication system.
                dataToUpdate.password = password;
            }

            await updateDoc(userRef, dataToUpdate);

            toast({ title: "Usuário atualizado!", description: "As informações foram salvas." });
            onUserUpdated();
            setIsOpen(false);
        } catch (error) {
            console.error("Error updating user:", error);
            toast({ variant: "destructive", title: "Erro ao atualizar", description: "Não foi possível salvar as alterações." });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Editar Usuário</DialogTitle>
                    <DialogDescription>Altere as informações do usuário. Deixe a senha em branco para não alterá-la.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="edit-name" className="text-right">Nome</Label>
                        <Input id="edit-name" value={name} onChange={(e) => setName(e.target.value)} className="col-span-3" />
                    </div>
                     <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="edit-username" className="text-right">Usuário</Label>
                        <Input id="edit-username" value={username} onChange={(e) => setUsername(e.target.value)} className="col-span-3" />
                    </div>
                     <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="edit-email" className="text-right">Email</Label>
                        <Input id="edit-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="col-span-3" />
                    </div>
                     <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="edit-password" className="text-right">Nova Senha</Label>
                        <Input id="edit-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="col-span-3" placeholder="Deixe em branco para manter"/>
                    </div>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Cancelar</Button>
                    </DialogClose>
                    <Button onClick={handleEditUser} disabled={isSaving}>
                        {isSaving ? "Salvando..." : "Salvar Alterações"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function UserRow({ user, onUserDeleted, onUserUpdated }: { user: User, onUserDeleted: (userId: string) => void, onUserUpdated: () => void }) {
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    
    return (
        <>
            <TableRow>
                <TableCell>
                    <Link href={`/${user.username}`} className="flex items-center gap-3 group" target="_blank">
                        <Avatar>
                            <AvatarImage src={user.avatarUrl} />
                            <AvatarFallback>{user.name ? user.name.charAt(0) : 'U'}</AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="font-medium group-hover:underline">{user.name}</p>
                            <p className="text-xs text-muted-foreground">@{user.username}</p>
                        </div>
                    </Link>
                </TableCell>
                <TableCell className="hidden md:table-cell">{user.email}</TableCell>
                <TableCell>
                     <Badge 
                        variant={user.role === 'Admin' ? 'destructive' : user.role === 'Moderador' ? 'secondary' : 'outline'}
                        className={cn(user.role === 'Moderador' && 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-700')}
                    >
                        {user.role}
                    </Badge>
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                    <Badge variant={user.status === 'Ativo' ? 'default' : 'secondary'} className={cn(user.status === 'Ativo' && 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300')}>
                        {user.status}
                    </Badge>
                </TableCell>
                <TableCell className="hidden lg:table-cell">{user.createdAt}</TableCell>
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
                                <DropdownMenuItem onClick={() => setIsEditDialogOpen(true)}>Editar</DropdownMenuItem>
                                <AlertDialogTrigger asChild>
                                    <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive">Excluir</DropdownMenuItem>
                                </AlertDialogTrigger>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Essa ação não pode ser desfeita. Isso excluirá permanentemente o usuário e todos os seus posts, comentários e outras contribuições.
                            </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => onUserDeleted(user.id)} className="bg-destructive hover:bg-destructive/90">Excluir</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </TableCell>
            </TableRow>
             <EditUserDialog 
                user={user}
                onUserUpdated={onUserUpdated}
                isOpen={isEditDialogOpen}
                setIsOpen={setIsEditDialogOpen}
            />
        </>
    )
}

export default function AdminUsersPage() {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();

    const fetchUsers = async () => {
        setLoading(true);
        setError(null);
        try {
            const usersCollection = collection(db, "users");
            const q = query(usersCollection, orderBy("createdAt", "desc"));
            const usersSnapshot = await getDocs(q);
            const usersList = usersSnapshot.docs.map(doc => {
                const data = doc.data();
                const date = data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt);
                return {
                    id: doc.id,
                    name: data.name,
                    username: data.username,
                    email: data.email,
                    role: data.role || "Usuário",
                    status: data.status || "Ativo",
                    createdAt: date.toLocaleDateString('pt-BR'),
                    avatarUrl: data.avatarUrl,
                } as User;
            });
            setUsers(usersList);
        } catch (err) {
             console.error("Error fetching users:", err);
            if (err instanceof Error && 'code' in err && (err as any).code === 'permission-denied') {
                setError("Permissão negada. Verifique as regras de segurança do Firestore.");
            } else {
                setError("Falha ao buscar usuários.");
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleDeleteUser = async (userId: string) => {
        try {
            const batch = writeBatch(db);

            // 1. Get and delete user's posts
            const postsQuery = query(collection(db, "posts"), where("author.uid", "==", userId));
            const postsSnapshot = await getDocs(postsQuery);
            postsSnapshot.forEach(doc => batch.delete(doc.ref));

            // 2. Get and delete user's post comments
            const commentsQuery = query(collection(db, "post_comments"), where("author.uid", "==", userId));
            const commentsSnapshot = await getDocs(commentsQuery);
            commentsSnapshot.forEach(doc => batch.delete(doc.ref));

            // 3. Get and delete user's forum threads
            const threadsQuery = query(collection(db, "forum_threads"), where("author.uid", "==", userId));
            const threadsSnapshot = await getDocs(threadsQuery);
            threadsSnapshot.forEach(doc => batch.delete(doc.ref));

            // 4. Get and delete user's forum posts/replies
            const forumPostsQuery = query(collection(db, "forum_posts"), where("author.uid", "==", userId));
            const forumPostsSnapshot = await getDocs(forumPostsQuery);
            forumPostsSnapshot.forEach(doc => batch.delete(doc.ref));
            
            // 5. Get and delete user's completed lessons
            const completedLessonsQuery = query(collection(db, "users", userId, "completedLessons"));
            const completedLessonsSnapshot = await getDocs(completedLessonsQuery);
            completedLessonsSnapshot.forEach(doc => batch.delete(doc.ref));

            // 6. Delete the user document itself
            const userRef = doc(db, "users", userId);
            batch.delete(userRef);

            // Commit the batch
            await batch.commit();

            toast({
                title: "Usuário e dados excluídos!",
                description: "O usuário e todas as suas contribuições foram removidos com sucesso.",
            });
            fetchUsers(); // Refresh the list
        } catch (error) {
            console.error("Error deleting user and their data:", error);
            toast({
                variant: "destructive",
                title: "Erro ao excluir",
                description: "Não foi possível remover o usuário e seus dados. Tente novamente.",
            });
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                 <div>
                    <h1 className="text-2xl font-bold">Gerenciamento de Usuários</h1>
                    <p className="text-muted-foreground">
                        Visualize e gerencie os usuários da plataforma.
                    </p>
                </div>
                <AddUserDialog onUserAdded={fetchUsers} />
            </div>
            
            {error && (
                 <Card className="w-full bg-destructive/10 border-destructive/30">
                    <CardHeader>
                        <CardTitle className="text-destructive">Erro de Acesso</CardTitle>
                        <CardDescription className="text-destructive/90">Não foi possível carregar a lista de usuários.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm font-semibold">Causa Provável:</p>
                        <p className="text-sm text-destructive/90">{error}</p>
                         <p className="text-sm font-semibold mt-4">Solução:</p>
                        <p className="text-sm text-destructive/90">Verifique se as regras de segurança do seu Firestore permitem a leitura da coleção 'users' por administradores autenticados.</p>
                    </CardContent>
                </Card>
            )}

            <Card>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-1/3">Usuário</TableHead>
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
                        {loading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <Skeleton className="h-10 w-10 rounded-full" />
                                            <Skeleton className="h-4 w-24" />
                                        </div>
                                    </TableCell>
                                    <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-40" /></TableCell>
                                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                    <TableCell className="hidden sm:table-cell"><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                    <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                                    <TableCell><Skeleton className="h-8 w-8" /></TableCell>
                                </TableRow>
                            ))
                        ) : (
                            users.map((user) => (
                               <UserRow 
                                    key={user.id} 
                                    user={user} 
                                    onUserDeleted={handleDeleteUser} 
                                    onUserUpdated={fetchUsers} 
                                />
                            ))
                        )}
                         {!loading && users.length === 0 && !error && (
                            <TableRow>
                                <TableCell colSpan={6} className="h-24 text-center">
                                    Nenhum usuário encontrado.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </Card>
        </div>
    );

    
}

    

    
