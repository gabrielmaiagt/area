export default function PostPage({ params }: { params: { postId: string } }) {
  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold">Detalhes da Postagem</h1>
      <p className="text-muted-foreground mt-2">Visualizando postagem com ID: {params.postId}. Este recurso estará disponível em breve.</p>
       <div className="mt-8 text-center border-2 border-dashed rounded-2xl p-12">
        <p className="text-muted-foreground">O conteúdo completo da postagem e os comentários serão exibidos aqui.</p>
      </div>
    </div>
  );
}
