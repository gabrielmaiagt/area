
"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton";
import NextImage from "next/image";
import Link from "next/link";
import { Progress } from "@/components/ui/progress";

type Course = {
    id: string;
    title: string;
    imageId: string;
    progress?: number;
}

interface CourseCardProps {
    course: Course;
}

export function CourseProfileCard({ course }: CourseCardProps) {
  const image = {
      "id": course.imageId,
      "imageUrl": `https://picsum.photos/seed/${course.imageId}/300/200`,
      "description": `Placeholder image for ${course.title}`,
      "imageHint": "education learning"
  }
  const progress = course.progress ?? 0;

  return (
    <Link href={`/curso/${course.id}`} className="block group">
        <Card className="flex items-center p-3 gap-4 hover:bg-accent/50 transition-colors">
            {image && (
                <div className="relative w-32 h-20 rounded-md overflow-hidden shrink-0">
                    <NextImage
                        src={image.imageUrl}
                        alt={image.description}
                        fill
                        className="object-cover"
                        data-ai-hint={image.imageHint}
                    />
                </div>
            )}
            <div className="flex-1 min-w-0">
                <h3 className="font-semibold truncate group-hover:text-primary">{course.title}</h3>
                <div className="flex items-center gap-2 mt-1">
                    <Progress value={progress} className="h-2 w-full max-w-xs" />
                    <span className="text-xs text-muted-foreground">{progress}%</span>
                </div>
            </div>
        </Card>
    </Link>
  );
}

export function CourseProfileSkeleton() {
    return (
        <Card className="flex items-center p-3 gap-4">
            <Skeleton className="h-20 w-32 rounded-md" />
            <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-full max-w-xs" />
            </div>
        </Card>
    )
}
