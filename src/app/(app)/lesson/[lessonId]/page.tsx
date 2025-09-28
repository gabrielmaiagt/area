export default function LessonPage({ params }: { params: { lessonId: string } }) {
  return (
    <div>
      <h1 className="text-3xl font-bold">Lesson Details</h1>
      <p className="text-muted-foreground mt-2">Viewing lesson with ID: {params.lessonId}. This feature is coming soon.</p>
       <div className="mt-8 text-center border-2 border-dashed rounded-2xl p-12">
        <p className="text-muted-foreground">The lesson video, content, and comments will be here.</p>
      </div>
    </div>
  );
}
