
"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import Link from "next/link";
import { MessageSquare } from "lucide-react";

type Thread = {
    id: string;
    title: string;
    createdAt: any;
    categoryId: string;
    categoryName?: string;
};

interface ThreadCardProps {
    thread: Thread;
}

export function ThreadCard({ thread }: ThreadCardProps) {
  let formattedDate = 'agora';
  if (thread.createdAt?.toDate) {
      formattedDate = formatDistanceToNow(thread.createdAt.toDate(), { addSuffix: true, locale: ptBR });
  } else if (typeof thread.createdAt === 'string') {
      formattedDate = formatDistanceToNow(new Date(thread.createdAt), { addSuffix: true, locale: ptBR });
  }

  return (
    <Card className="hover:bg-accent/50 transition-colors">
        <CardContent className="p-4">
             <Link href={`/forum/${thread.categoryId}/${thread.id}`} className="font-semibold text-base hover:underline block mb-1">{thread.title}</Link>
             <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1.5">
                    <MessageSquare className="h-4 w-4" />
                    <span>Postado em <Link href={`/forum/${thread.categoryId}`} className="font-medium text-primary hover:underline">{thread.categoryName}</Link></span>
                </div>
                <span>{formattedDate}</span>
             </div>
        </CardContent>
    </Card>
  );
}

export function ThreadSkeleton() {
    return (
        <Card>
            <CardContent className="p-4 space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <div className="flex items-center gap-4">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-4 w-24" />
                </div>
            </CardContent>
        </Card>
    )
}
