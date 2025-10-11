
"use client"

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Send, AlertTriangle, UserPlus, X } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, orderBy } from "firebase/firestore";
import { 
    Dialog, 
    DialogContent, 
    DialogHeader, 
    DialogTitle, 
    DialogTrigger,
    DialogFooter,
    DialogClose
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";


type UserOption = {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string;
}

function UserSelectionDialog({ allUsers, selectedUsers, setSelectedUsers, loading, children }: { 
    allUsers: UserOption[], 
    selectedUsers: string[], 
    setSelectedUsers: (ids: string[]) => void, 
    loading: boolean,
    children: React.ReactNode 
}) {
    const [searchQuery, setSearchQuery] = useState("");
    const [internalSelection, setInternalSelection] = useState<string[]>(selectedUsers);

    useEffect(() => {
        setInternalSelection(selectedUsers);
    }, [selectedUsers]);

    const filteredUsers = useMemo(() => {
        if (!searchQuery) return allUsers;
        return allUsers.filter(user => 
            user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            user.email.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [allUsers, searchQuery]);

    const handleSelect = (userId: string) => {
        setInternalSelection(prev => 
            prev.includes(userId) 
                ? prev.filter(id => id !== userId) 
                : [...prev, userId]
        );
    }
    
    const handleConfirm = () => {
        setSelectedUsers(internalSelection);
    }

    return (
        <Dialog onOpenChange={(open) => !open && setInternalSelection(selectedUsers)}>
            <DialogTrigger asChild>
                {children}
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Selecionar Destinatários</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                     <Input 
                        placeholder="Buscar por nome ou email..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <ScrollArea className="h-72 border rounded-md">
                        <div className="p-4 space-y-3">
                           {loading ? Array.from({length: 3}).map((_, i) => (
                               <div key={i} className="flex items-center gap-3">
                                   <Skeleton className="h-5 w-5" />
                                   <Skeleton className="h-10 w-10 rounded-full" />
                                   <div className="space-y-1.5">
                                       <Skeleton className="h-4 w-24" />
                                       <Skeleton className="h-3 w-32" />
                                   </div>
                               </div>
                           )) : filteredUsers.map(user => (
                                <div key={user.id} className="flex items-center gap-3">
                                    <Checkbox 
                                        id={`user-${user.id}`}
                                        checked={internalSelection.includes(user.id)}
                                        onCheckedChange={() => handleSelect(user.id)}
                                    />
                                    <Label htmlFor={`user-${user.id}`} className="flex-1 flex items-center gap-3 cursor-pointer">
                                        <Avatar className="h-10 w-10">
                                            <AvatarImage src={user.avatarUrl} />
                                            <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <p className="font-medium">{user.name}</p>
                                            <p className="text-xs text-muted-foreground">{user.email}</p>
                                        </div>
                                    </Label>
                                </div>
                            ))}
                             {!loading && filteredUsers.length === 0 && (
                                <p className="text-center text-sm text-muted-foreground py-8">Nenhum usuário encontrado.</p>
                            )}
                        </div>
                    </ScrollArea>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button type="button" variant="secondary">Cancelar</Button>
                    </DialogClose>
                     <DialogClose asChild>
                        <Button type="button" onClick={handleConfirm}>
                            Confirmar ({internalSelection.length})
                        </Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default function AdminSendEmailPage() {
    const { toast } = useToast();
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [sendTo, setSendTo] = useState("all");
    const [allUsers, setAllUsers] = useState<UserOption[]>([]);
    const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
    const [loadingUsers, setLoadingUsers] = useState(false);

    useEffect(() => {
        const fetchUsers = async () => {
            setLoadingUsers(true);
            try {
                const usersCollection = collection(db, "users");
                const q = query(usersCollection, orderBy("name"));
                const snapshot = await getDocs(q);
                const usersList = snapshot.docs.map(doc => {
                    const data = doc.data();
                    return {
                        id: doc.id,
                        name: data.name,
                        email: data.email,
                        avatarUrl: data.avatarUrl,
                    };
                });
                setAllUsers(usersList);
            } catch (error) {
                toast({ variant: "destructive", title: "Erro ao carregar usuários" });
            } finally {
                setLoadingUsers(false);
            }
        };
        fetchUsers();
    }, [toast]);

    const handleSendEmail = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!subject.trim() || !message.trim()) {
            toast({
                variant: "destructive",
                title: "Campos obrigatórios",
                description: "Por favor, preencha o assunto e a mensagem.",
            });
            return;
        }

        if (sendTo === 'selected' && selectedUsers.length === 0) {
            toast({
                variant: "destructive",
                title: "Nenhum usuário selecionado",
                description: "Por favor, selecione pelo menos um usuário para enviar o e-mail.",
            });
            return;
        }

        setIsSending(true);
        
        const payload = {
            subject,
            message,
            userIds: sendTo === 'selected' ? selectedUsers : undefined,
        };

        try {
            const response = await fetch('/api/send-bulk-email', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Ocorreu um erro desconhecido.');
            }

            toast({
                title: "E-mails na fila para envio!",
                description: result.message || "A sua mensagem está a ser processada.",
            });
            setSubject("");
            setMessage("");
            setSelectedUsers([]);

        } catch (err: any) {
            console.error("Error sending bulk email: ", err);
            setError(err.message);
            toast({
                variant: "destructive",
                title: "Erro ao Enviar",
                description: err.message || "Não foi possível enviar a campanha de e-mail.",
            });
        } finally {
            setIsSending(false);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold">Enviar Email em Massa</h1>
                <p className="text-muted-foreground">
                    Envie uma mensagem de e-mail para todos os utilizadores registados na plataforma.
                </p>
            </div>

            <form onSubmit={handleSendEmail}>
                <Card className="max-w-3xl">
                    <CardHeader>
                        <CardTitle>Compor E-mail</CardTitle>
                        <CardDescription>Esta mensagem será enviada para o e-mail de cada utilizador.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="space-y-2">
                             <Label>Destinatários</Label>
                             <RadioGroup value={sendTo} onValueChange={setSendTo} className="flex items-center gap-6">
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="all" id="all" />
                                    <Label htmlFor="all">Todos os usuários</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="selected" id="selected" />
                                    <Label htmlFor="selected">Selecionar usuários</Label>
                                </div>
                            </RadioGroup>
                        </div>
                        
                        {sendTo === 'selected' && (
                            <div className="space-y-2">
                                <Label>Usuários Selecionados</Label>
                                 <UserSelectionDialog 
                                     allUsers={allUsers}
                                     selectedUsers={selectedUsers}
                                     setSelectedUsers={setSelectedUsers}
                                     loading={loadingUsers}
                                 >
                                    <Button type="button" variant="outline" className="w-full justify-start text-left h-auto">
                                        {selectedUsers.length > 0 ? (
                                            <div className="flex flex-wrap gap-1 py-1">
                                                {selectedUsers.slice(0, 5).map(id => {
                                                    const user = allUsers.find(u => u.id === id);
                                                    return user ? <Badge key={id} variant="secondary">{user.name}</Badge> : null;
                                                })}
                                                {selectedUsers.length > 5 && (
                                                    <Badge variant="outline">+{selectedUsers.length - 5} outros</Badge>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="text-muted-foreground">Clique para selecionar</span>
                                        )}
                                    </Button>
                                </UserSelectionDialog>
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="subject">Assunto</Label>
                            <Input 
                                id="subject" 
                                placeholder="Anúncio importante sobre a plataforma" 
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                                disabled={isSending}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="message">Mensagem</Label>
                            <Textarea
                                id="message"
                                placeholder="Escreva a sua mensagem aqui. Você pode usar HTML para formatar o texto."
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                disabled={isSending}
                                rows={12}
                            />
                        </div>
                        {error && (
                            <Alert variant="destructive">
                                <AlertTriangle className="h-4 w-4" />
                                <AlertTitle>Falha na API</AlertTitle>
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        )}
                    </CardContent>
                    <CardFooter>
                        <Button type="submit" disabled={isSending || (sendTo === 'selected' && loadingUsers)}>
                            {isSending ? "Enviando..." : <>
                                <Send className="mr-2 h-4 w-4" />
                                Enviar E-mail
                            </>}
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </div>
    );
}
