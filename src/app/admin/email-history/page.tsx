
"use client"

import { useEffect, useState } from "react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { collection, getDocs, orderBy, query, deleteDoc, doc, writeBatch } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Button } from "@/components/ui/button";
import { Eye, Trash2 } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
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
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

type EmailHistory = {
    id: string;
    subject: string;
    message: string;
    sentAt: any;
    recipientCount: number;
    target: string;
};

function HistoryRowSkeleton() {
    return (
        <TableRow>
            <TableCell><Skeleton className="h-5 w-3/4" /></TableCell>
            <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-24" /></TableCell>
            <TableCell className="hidden sm:table-cell text-center"><Skeleton className="h-5 w-12 mx-auto" /></TableCell>
            <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
        </TableRow>
    );
}

export default function AdminEmailHistoryPage() {
    const [history, setHistory] = useState<EmailHistory[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();

    const fetchHistory = async () => {
        setLoading(true);
        setError(null);
        try {
            const historyCollection = collection(db, "email_history");
            const q = query(historyCollection, orderBy("sentAt", "desc"));
            const snapshot = await getDocs(q);
            const historyList = snapshot.docs.map(doc => {
                const data = doc.data();
                return { id: doc.id, ...data } as EmailHistory;
            });
            setHistory(historyList);
        } catch (err) {
            console.error("Error fetching email history:", err);
            setError("Falha ao buscar o histórico. A coleção 'email_history' pode não existir ou as regras de segurança podem estar a impedir o acesso.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    const handleDelete = async (id: string) => {
        try {
            await deleteDoc(doc(db, "email_history", id));
            toast({ title: "Registo excluído!" });
            fetchHistory(); // Refresh list
        } catch (error) {
            console.error("Error deleting history item:", error);
            toast({ variant: "destructive", title: "Erro ao excluir" });
        }
    };

    const handleClearHistory = async () => {
        try {
            const historyCollection = collection(db, "email_history");
            const snapshot = await getDocs(historyCollection);
            
            if (snapshot.empty) {
                toast({ title: "Nenhum registo para limpar." });
                return;
            }

            const batch = writeBatch(db);
            snapshot.docs.forEach(doc => batch.delete(doc.ref));
            await batch.commit();

            toast({ title: "Histórico limpo!", description: "Todos os registos foram excluídos." });
            setHistory([]);

        } catch (error) {
            console.error("Error clearing history: ", error);
            toast({ variant: "destructive", title: "Erro ao limpar", description: "Não foi possível excluir os registos." });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-2xl font-bold">Histórico de Emails Enviados</h1>
                    <p className="text-muted-foreground">
                        Consulte todos os e-mails em massa enviados pela plataforma.
                    </p>
                </div>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" disabled={history.length === 0 || loading}>
                            <Trash2 className="mr-2 h-4 w-4" /> Limpar Histórico
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Limpar todo o histórico?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta ação não pode ser desfeita. Todos os {history.length} registos serão permanentemente excluídos.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleClearHistory} className="bg-destructive hover:bg-destructive/90">Sim, Limpar Tudo</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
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
                            <TableHead className="w-[50%]">Assunto</TableHead>
                            <TableHead className="hidden md:table-cell">Destinatários</TableHead>
                            <TableHead className="hidden sm:table-cell text-center">Nº de Envios</TableHead>
                            <TableHead className="text-right">Data de Envio</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            Array.from({ length: 5 }).map((_, i) => <HistoryRowSkeleton key={i} />)
                        ) : history.length > 0 ? (
                            history.map((item) => (
                                <Dialog key={item.id}>
                                    <TableRow className="cursor-pointer">
                                        <TableCell>
                                            <DialogTrigger asChild>
                                                <span className="font-medium hover:underline">{item.subject}</span>
                                            </DialogTrigger>
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell">
                                            <Badge variant="secondary">{item.target}</Badge>
                                        </TableCell>
                                        <TableCell className="hidden sm:table-cell text-center">{item.recipientCount}</TableCell>
                                        <TableCell className="text-right text-muted-foreground text-sm">
                                            {item.sentAt?.toDate ? format(item.sentAt.toDate(), "dd/MM/yyyy HH:mm", { locale: ptBR }) : 'N/A'}
                                        </TableCell>
                                    </TableRow>
                                    <DialogContent className="max-w-3xl">
                                        <DialogHeader>
                                            <DialogTitle>{item.subject}</DialogTitle>
                                            <DialogDescription>
                                                Enviado para {item.target} em {item.sentAt?.toDate ? format(item.sentAt.toDate(), "dd 'de' LLLL 'de' yyyy 'às' HH:mm", { locale: ptBR }) : 'N/A'}.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <div className="mt-4 prose dark:prose-invert max-w-none max-h-[60vh] overflow-y-auto rounded-lg border p-4" dangerouslySetInnerHTML={{ __html: item.message }} />
                                        <DialogFooter className="mt-4">
                                             <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="destructive">
                                                        <Trash2 className="mr-2 h-4 w-4" /> Excluir Registo
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Excluir este registo?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            A ação não pode ser desfeita. Isto apenas removerá o registo do histórico, não irá cancelar um e-mail já enviado.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDelete(item.id)} className="bg-destructive hover:bg-destructive/90">Excluir</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center">
                                    Nenhum e-mail foi enviado ainda.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </Card>
        </div>
    );
}
