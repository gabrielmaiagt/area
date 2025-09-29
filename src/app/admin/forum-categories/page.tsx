
"use client"

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, PlusCircle, Trash2, Edit } from "lucide-react";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, getDocs, orderBy, query, addDoc, deleteDoc, doc, updateDoc, writeBatch } from "firebase/firestore";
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
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

type Category = {
    id: string;
    name: string;
    description: string;
    threadCount: number;
}

async function seedDefaultCategories() {
    const defaultCategories = [
        { name: "Geral", description: "Discussões gerais sobre qualquer tópico.", threadCount: 0 },
        { name: "React", description: "Tudo sobre a biblioteca React, hooks, e ecossistema.", threadCount: 0 },
        { name: "Desenvolvimento Web", description: "Frontend, backend, APIs, e tudo mais.", threadCount: 0 },
    ];
    
    const batch = writeBatch(db);
    const categoriesCollection = collection(db, "forum_categories");
    
    defaultCategories.forEach(category => {
        const docRef = doc(categoriesCollection);
        batch.set(docRef, category);
    });
    
    await batch.commit();
}


function ManageCategoryDialog({ category, onSaved, isOpen, setIsOpen }: { category?: Category | null, onSaved: () => void, isOpen: boolean, setIsOpen: (isOpen: boolean) => void }) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const isEditing = !!category;

    useEffect(() => {
        if (isOpen) {
            setName(isEditing ? category.name : "");
            setDescription(isEditing ? category.description : "");
        }
    }, [category, isEditing, isOpen]);
    
    const handleSave = async () => {
        if (!name.trim() || !description.trim()) {
            toast({
                variant: "destructive",
                title: "Campos obrigatórios",
                description: "Por favor, preencha o nome e a descrição.",
            });
            return;
        }

        setIsSaving(true);
        try {
            if (isEditing) {
                const categoryRef = doc(db, "forum_categories", category.id);
                await updateDoc(categoryRef, { name, description });
                toast({ title: "Categoria atualizada!", });
            } else {
                await addDoc(collection(db, "forum_categories"), {
                    name,
                    description,
                    threadCount: 0,
                });
                toast({ title: "Categoria adicionada!", });
            }
            onSaved();
            setIsOpen(false);
        } catch (error) {
            console.error("Error saving category:", error);
            toast({ variant: "destructive", title: "Erro ao salvar", description: "Não foi possível salvar a categoria." });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
             <DialogTrigger asChild>
                {!isEditing && (
                    <Button>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Adicionar Categoria
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{isEditing ? "Editar Categoria" : "Adicionar Nova Categoria"}</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="name" className="text-right">Nome</Label>
                        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="col-span-3" />
                    </div>
                     <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="description" className="text-right">Descrição</Label>
                        <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} className="col-span-3" rows={3} />
                    </div>
                </div>
                <DialogFooter>
                    <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
                    <Button onClick={handleSave} disabled={isSaving}>
                        {isSaving ? "Salvando..." : (isEditing ? "Salvar Alterações" : "Salvar Categoria")}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}


function CategoryRow({ category, onCategoryDeleted, onCategoryUpdated }: { category: Category, onCategoryDeleted: (id: string) => void, onCategoryUpdated: () => void }) {
    const [isEditOpen, setIsEditOpen] = useState(false);
    
    return (
        <>
            <TableRow>
                <TableCell>
                    <p className="font-semibold">{category.name}</p>
                    <p className="text-sm text-muted-foreground">{category.description}</p>
                </TableCell>
                <TableCell className="text-center">{category.threadCount}</TableCell>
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
                                <DropdownMenuItem onClick={() => setIsEditOpen(true)}><Edit className="mr-2 h-4 w-4" />Editar</DropdownMenuItem>
                                <AlertDialogTrigger asChild>
                                    <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" disabled={category.threadCount > 0}>
                                        <Trash2 className="mr-2 h-4 w-4" />Excluir
                                    </DropdownMenuItem>
                                </AlertDialogTrigger>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Essa ação não pode ser desfeita. Isso excluirá permanentemente a categoria <span className="font-bold">{category.name}</span>. Você só pode excluir categorias que não tenham tópicos.
                            </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={() => onCategoryDeleted(category.id)} className="bg-destructive hover:bg-destructive/90">Excluir</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </TableCell>
            </TableRow>
            <ManageCategoryDialog category={category} onSaved={onCategoryUpdated} isOpen={isEditOpen} setIsOpen={setIsEditOpen} />
        </>
    );
}

function CategoryRowSkeleton() {
    return (
        <TableRow>
            <TableCell>
                <div className="space-y-2">
                    <Skeleton className="h-5 w-1/3" />
                    <Skeleton className="h-4 w-2/3" />
                </div>
            </TableCell>
            <TableCell className="text-center"><Skeleton className="h-4 w-4 mx-auto" /></TableCell>
            <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
        </TableRow>
    )
}

export default function AdminForumCategoriesPage() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isAddOpen, setIsAddOpen] = useState(false);
    const { toast } = useToast();

    const fetchCategories = async (isInitialFetch = false) => {
        setLoading(true);
        setError(null);
        try {
            const categoriesCollection = collection(db, "forum_categories");
            const q = query(categoriesCollection, orderBy("name"));
            const snapshot = await getDocs(q);

            if (isInitialFetch && snapshot.empty) {
                toast({ title: "Nenhuma categoria encontrada", description: "Criando categorias padrão..." });
                await seedDefaultCategories();
                // Refetch after seeding
                const newSnapshot = await getDocs(q);
                const list = newSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
                setCategories(list);
            } else {
                 const list = snapshot.docs.map(doc => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        name: data.name,
                        description: data.description,
                        threadCount: data.threadCount || 0,
                    } as Category;
                });
                setCategories(list);
            }

        } catch (err) {
            console.error("Error fetching categories:", err);
            setError("Falha ao buscar categorias do fórum.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCategories(true);
    }, []);

    const handleDelete = async (id: string) => {
        try {
            await deleteDoc(doc(db, "forum_categories", id));
            toast({ title: "Categoria excluída!", });
            fetchCategories(); // Refresh list
        } catch (error) {
            console.error("Error deleting category:", error);
            toast({ variant: "destructive", title: "Erro ao excluir", });
        }
    };

    return (
        <div className="space-y-6">
             <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold">Categorias do Fórum</h1>
                    <p className="text-muted-foreground">
                        Adicione, edite e gerencie as categorias do fórum.
                    </p>
                </div>
                <ManageCategoryDialog onSaved={fetchCategories} isOpen={isAddOpen} setIsOpen={setIsAddOpen} />
            </div>

            {error && (
                 <Card className="w-full bg-destructive/10 border-destructive/30">
                    <CardHeader>
                        <CardTitle className="text-destructive">Erro de Acesso</CardTitle>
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
                            <TableHead className="w-[70%]">Categoria</TableHead>
                            <TableHead className="text-center">Tópicos</TableHead>
                            <TableHead>
                                <span className="sr-only">Ações</span>
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            Array.from({ length: 3 }).map((_, i) => <CategoryRowSkeleton key={i} />)
                        ) : (
                            categories.map((category) => (
                                <CategoryRow 
                                    key={category.id} 
                                    category={category} 
                                    onCategoryDeleted={handleDelete}
                                    onCategoryUpdated={() => fetchCategories()}
                                />
                            ))
                        )}
                        {!loading && categories.length === 0 && !error && (
                            <TableRow>
                                <TableCell colSpan={3} className="h-24 text-center">
                                    Nenhuma categoria encontrada.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </Card>
        </div>
    );
}

    