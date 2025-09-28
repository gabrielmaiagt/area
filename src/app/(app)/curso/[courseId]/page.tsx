export default function CoursePage({ params }: { params: { courseId: string } }) {
  return (
    <div>
      <h1 className="text-3xl font-bold">Detalhes do Curso</h1>
      <p className="text-muted-foreground mt-2">Visualizando curso com ID: {params.courseId}. Este recurso estará disponível em breve.</p>
       <div className="mt-8 text-center border-2 border-dashed rounded-2xl p-12">
        <p className="text-muted-foreground">O banner, a descrição, os módulos e as lições do curso estarão aqui.</p>
      </div>
    </div>
  );
}
