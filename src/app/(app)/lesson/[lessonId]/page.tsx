export default function LessonPage({ params }: { params: { lessonId: string } }) {
  return (
    <div>
      <h1 className="text-3xl font-bold">Detalhes da Lição</h1>
      <p className="text-muted-foreground mt-2">Visualizando lição com ID: {params.lessonId}. Este recurso estará disponível em breve.</p>
       <div className="mt-8 text-center border-2 border-dashed rounded-2xl p-12">
        <p className="text-muted-foreground">O vídeo da lição, conteúdo e comentários estarão aqui.</p>
      </div>
    </div>
  );
}
