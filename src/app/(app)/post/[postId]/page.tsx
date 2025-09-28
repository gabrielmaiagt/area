export default function PostPage({ params }: { params: { postId: string } }) {
  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold">Post Details</h1>
      <p className="text-muted-foreground mt-2">Viewing post with ID: {params.postId}. This feature is coming soon.</p>
       <div className="mt-8 text-center border-2 border-dashed rounded-2xl p-12">
        <p className="text-muted-foreground">The full post content and comments will be displayed here.</p>
      </div>
    </div>
  );
}
