export default function ThreadPage({ params }: { params: { categoryId: string, threadId: string } }) {
  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold">Forum Thread</h1>
      <p className="text-muted-foreground mt-2">Viewing thread {params.threadId} in category {params.categoryId}. This feature is coming soon.</p>
       <div className="mt-8 text-center border-2 border-dashed rounded-2xl p-12">
        <p className="text-muted-foreground">The full thread content and its replies will be displayed here.</p>
      </div>
    </div>
  );
}
