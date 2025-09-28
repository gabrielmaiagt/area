
"use client"

import {
  Card,
  CardContent,
} from "@/components/ui/card";
import PlaceHolderImages from "@/lib/placeholder-images.json";
import NextImage from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";

type Course = {
    id: string;
    title: string;
    description: string;
    imageId: string;
    status: "Publicado" | "Rascunho";
}

function CourseCard({ course }: { course: Course }) {
  const image = PlaceHolderImages.find(img => img.id === course.imageId);
  if (!image) return null;

  return (
    <Link href={`/curso/${course.id}`} className="block group">
      <Card className="rounded-2xl overflow-hidden shadow-md transition-transform group-hover:scale-[1.02] group-hover:shadow-xl">
        <div className="aspect-[16/9] overflow-hidden">
             <NextImage
                src={image.imageUrl}
                alt={image.description}
                width={600}
                height={338}
                className="w-full h-full object-cover transition-transform group-hover:scale-110"
                data-ai-hint={image.imageHint}
            />
        </div>
        <CardContent className="p-4">
            <h3 className="font-semibold text-lg truncate group-hover:text-primary">{course.title}</h3>
            <p className="text-sm text-muted-foreground line-clamp-2">{course.description}</p>
        </CardContent>
      </Card>
    </Link>
  );
}

function CourseCardSkeleton() {
    return (
        <Card className="rounded-2xl overflow-hidden">
            <Skeleton className="w-full aspect-[16/9]" />
            <CardContent className="p-4 space-y-2">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-full" />
                 <Skeleton className="h-4 w-1/2" />
            </CardContent>
        </Card>
    )
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

   useEffect(() => {
    const fetchCourses = async () => {
      setLoading(true);
      try {
        const coursesCollection = collection(db, "courses");
        const q = query(coursesCollection, where("status", "==", "Publicado"));
        const coursesSnapshot = await getDocs(q);
        const coursesList = coursesSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                title: data.title || "Curso sem título",
                description: data.description || "Sem descrição.",
                status: data.status,
                imageId: data.imageId || "course-react",
            } as Course;
        });
        setCourses(coursesList);
      } catch (error) {
        console.error("Error fetching courses:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, []);


  return (
    <div>
      <h1 className="text-3xl font-bold">Cursos</h1>
      <p className="text-muted-foreground mt-2">Explore nosso catálogo de cursos e comece sua jornada de aprendizado.</p>
      
      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
                <CourseCardSkeleton key={i} />
            ))}
        </div>
      ) : courses.length > 0 ? (
         <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
        </div>
      ) : (
        <div className="mt-8 text-center border-2 border-dashed rounded-2xl p-12">
            <p className="text-muted-foreground">Nenhum curso publicado encontrado no momento.</p>
        </div>
      )}

    </div>
  );
}

    
    