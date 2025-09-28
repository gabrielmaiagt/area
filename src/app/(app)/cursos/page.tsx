import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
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
  return (
    <Card className="flex flex-col h-full rounded-2xl shadow-md overflow-hidden transition-transform hover:scale-[1.02] hover:shadow-xl">
      {course.image && (
        <div className="relative w-full aspect-video">
           <NextImage
            src={course.image.imageUrl}
            alt={course.image.description}
            fill
            className="object-cover"
            data-ai-hint={course.image.imageHint}
          />
        </div>
      )}
      <CardHeader>
        <CardTitle>{course.title}</CardTitle>
        <CardDescription className="line-clamp-2">{course.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-grow">
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-muted-foreground">Progresso</span>
            <span className="text-sm font-semibold">{course.progress}%</span>
          </div>
          <Progress value={course.progress} className="h-2" />
        </div>
      </CardContent>
      <CardFooter>
        <Button asChild className="w-full">
            <Link href={`/curso/${course.id}`}>Continuar Aprendendo</Link>
        </Button>
      </CardFooter>
    </Card>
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
