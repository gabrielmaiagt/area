
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function PostSkeleton() {
    return (
        <Card className="mb-6 rounded-2xl overflow-hidden bg-card/70 backdrop-blur-xl border-border/20">
            <div className="p-4 sm:p-5">
                <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                    </div>
                </div>
            </div>
            <div className="px-4 sm:px-5 pb-2 space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
            </div>
            <div className="px-2 sm:px-4 py-3 flex justify-between items-center">
                <div className="flex gap-4">
                    <Skeleton className="h-6 w-12 rounded-md" />
                    <Skeleton className="h-6 w-12 rounded-md" />
                </div>
                <Skeleton className="h-8 w-8 rounded-full" />
            </div>
        </Card>
    )
}
