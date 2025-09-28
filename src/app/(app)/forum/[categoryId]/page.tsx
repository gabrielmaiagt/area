export default function ForumCategoryPage({ params }: { params: { categoryId: string } }) {
  return (
    <div>
      <h1 className="text-3xl font-bold">Forum Category</h1>
      <p className="text-muted-foreground mt-2">Viewing topics in category: {params.categoryId}. This feature is coming soon.</p>
       <div className="mt-8 text-center border-2 border-dashed rounded-2xl p-12">
        <p className="text-muted-foreground">A list of topics for this category will be displayed here.</p>
      </div>
    </div>
  );
}
