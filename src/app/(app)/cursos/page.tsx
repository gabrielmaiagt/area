import {
  Card,
} from "@/components/ui/card";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import NextImage from "next/image";
import Link from "next/link";

const courseImage = PlaceHolderImages.find(img => img.id === 'course-react');

const courses = [
  {
    id: "1",
    title: "Introdução ao React com Next.js",
    description: "Aprenda os fundamentos do React e como construir aplicações web modernas com o framework Next.js.",
    image: courseImage,
    progress: 65,
  }
];

function CourseCard({ course }: { course: (typeof courses)[0] }) {
  if (!course.image) return null;

  return (
    <Link href={`/curso/${course.id}`} className="block group">
      <Card className="rounded-2xl overflow-hidden shadow-md transition-transform group-hover:scale-[1.02] group-hover:shadow-xl">
        <div className="relative w-full aspect-video">
           <NextImage
            src={course.image.imageUrl}
            alt={course.image.description}
            fill
            className="object-cover"
            data-ai-hint={course.image.imageHint}
          />
        </div>
      </Card>
    </Link>
  );
}

export default function CoursesPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold">Cursos</h1>
      <p className="text-muted-foreground mt-2">Explore nosso catálogo de cursos e continue seu aprendizado.</p>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {courses.map((course) => (
          <CourseCard key={course.id} course={course} />
        ))}
        {/* Você pode adicionar mais <CourseCard /> aqui */}
      </div>
    </div>
  );
}
