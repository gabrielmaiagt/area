export default function ThreadPage({ params }: { params: { categoryId: string, threadId: string } }) {
  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold">Tópico do Fórum</h1>
      <p className="text-muted-foreground mt-2">Visualizando tópico {params.threadId} na categoria {params.categoryId}. Este recurso estará disponível em breve.</p>
       <div className="mt-8 text-center border-2 border-dashed rounded-2xl p-12">
        <p className="text-muted-foreground">O conteúdo completo do tópico e suas respostas serão exibidos aqui.</p>
      </div>
    </div>
  );
}
