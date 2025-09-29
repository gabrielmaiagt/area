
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
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { collection, getDocs, orderBy, query, writeBatch } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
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


type Log = {
    id: string;
    level: "log" | "error" | "warn";
    message: string;
    source?: string;
    timestamp: any;
    data?: Record<string, any>;
};

function LogRowSkeleton() {
    return (
        <TableRow>
            <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
            <TableCell><Skeleton className="h-5 w-full" /></TableCell>
            <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-24" /></TableCell>
            <TableCell className="text-right"><Skeleton className="h-5 w-32 ml-auto" /></TableCell>
        </TableRow>
    );
}

export default function AdminLogsPage() {
    const [logs, setLogs] = useState<Log[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { toast } = useToast();

    const fetchLogs = async () => {
        setLoading(true);
        setError(null);
        try {
            const logsCollection = collection(db, "app_logs");
            const q = query(logsCollection, orderBy("timestamp", "desc"));
            const snapshot = await getDocs(q);
            const logsList = snapshot.docs.map(doc => {
                const data = doc.data();
                return { id: doc.id, ...data } as Log;
            });
            setLogs(logsList);
        } catch (err) {
            console.error("Error fetching logs:", err);
            setError("Falha ao buscar os logs do aplicativo. A coleção 'app_logs' pode não existir ou as regras de segurança podem estar impedindo o acesso.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, []);

    const handleClearLogs = async () => {
        try {
            const logsCollection = collection(db, "app_logs");
            const snapshot = await getDocs(logsCollection);
            
            if (snapshot.empty) {
                toast({ title: "Nenhum log para limpar." });
                return;
            }

            const batch = writeBatch(db);
            snapshot.docs.forEach(doc => {
                batch.delete(doc.ref);
            });

            await batch.commit();

            toast({ title: "Logs limpos!", description: "Todos os registros de log foram excluídos." });
            setLogs([]); // Clear logs from state immediately

        } catch (error) {
            console.error("Error clearing logs: ", error);
            toast({
                variant: "destructive",
                title: "Erro ao limpar logs",
                description: "Não foi possível excluir os registros."
            });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold">Logs do Aplicativo</h1>
                    <p className="text-muted-foreground">
                        Visualize logs e erros registrados em toda a aplicação.
                    </p>
                </div>
                 <div className="flex items-center gap-2">
                     <Badge variant="outline">{logs.length} Registros</Badge>
                     <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="icon" disabled={logs.length === 0}>
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Limpar Logs</span>
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Esta ação não pode ser desfeita. Isso excluirá permanentemente todos os {logs.length} registros de log.
                            </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleClearLogs} className="bg-destructive hover:bg-destructive/90">Sim, Limpar Tudo</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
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
                <Table className="table-fixed">
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[120px]">Nível</TableHead>
                            <TableHead>Mensagem</TableHead>
                            <TableHead className="hidden md:table-cell w-[180px]">Origem</TableHead>
                            <TableHead className="text-right w-[180px]">Data</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            Array.from({ length: 5 }).map((_, i) => <LogRowSkeleton key={i} />)
                        ) : logs.length > 0 ? (
                            logs.map((log) => {
                                const formattedDate = log.timestamp?.toDate ? format(log.timestamp.toDate(), "dd/MM/yyyy HH:mm:ss", { locale: ptBR }) : 'N/A';
                                return (
                                    <TableRow key={log.id}>
                                        <TableCell>
                                            <Badge
                                                variant={log.level === 'error' ? 'destructive' : 'secondary'}
                                                className={cn(
                                                    'whitespace-nowrap',
                                                    log.level === 'log' && 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
                                                    log.level === 'warn' && 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                                                )}
                                            >
                                                {log.level.toUpperCase()}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="break-words">
                                            <p className="font-mono text-sm">{log.message}</p>
                                             {log.data && (
                                                <pre className="mt-2 text-xs text-muted-foreground bg-muted/50 p-2 rounded-md overflow-x-auto">
                                                    {JSON.stringify(log.data, null, 2)}
                                                </pre>
                                            )}
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell font-mono text-xs">{log.source || 'Não especificado'}</TableCell>
                                        <TableCell className="text-right text-muted-foreground text-xs whitespace-nowrap">{formattedDate}</TableCell>
                                    </TableRow>
                                )
                            })
                        ) : (
                            <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center">
                                    Nenhum log encontrado.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </Card>
        </div>
    );
}
