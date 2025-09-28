export default function CoursePage({ params }: { params: { courseId: string } }) {
  return (
    <div>
      <h1 className="text-3xl font-bold">Course Details</h1>
      <p className="text-muted-foreground mt-2">Viewing course with ID: {params.courseId}. This feature is coming soon.</p>
       <div className="mt-8 text-center border-2 border-dashed rounded-2xl p-12">
        <p className="text-muted-foreground">The course banner, description, modules, and lessons will be here.</p>
      </div>
    </div>
  );
}
