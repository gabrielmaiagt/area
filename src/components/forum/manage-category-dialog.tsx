
"use client"

import { useState, useEffect, ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { db } from "@/lib/firebase";
import { collection, addDoc, doc, updateDoc } from "firebase/firestore";

type Category = {
    id: string;
    name: string;
    description: string;
    threadCount: number;
}

interface ManageCategoryDialogProps {
    category?: Category | null;
    children?: ReactNode;
    onSaved: () => void;
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
}

export function ManageCategoryDialog({ category, children, onSaved, isOpen, setIsOpen }: ManageCategoryDialogProps) {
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
             {children && <DialogTrigger asChild>{children}</DialogTrigger>}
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
