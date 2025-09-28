export default function ForumCategoryPage({ params }: { params: { categoryId: string } }) {
  return (
    <div>
      <h1 className="text-3xl font-bold">Categoria do Fórum</h1>
      <p className="text-muted-foreground mt-2">Visualizando tópicos na categoria: {params.categoryId}. Este recurso estará disponível em breve.</p>
       <div className="mt-8 text-center border-2 border-dashed rounded-2xl p-12">
        <p className="text-muted-foreground">Uma lista de tópicos para esta categoria será exibida aqui.</p>
      </div>
    </div>
  );
}
