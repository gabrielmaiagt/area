import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Heart, MessageCircle, Bookmark, Image as ImageIcon, Send } from "lucide-react";
import NextImage from "next/image";
import { PlaceHolderImages } from "@/lib/placeholder-images";

const userAvatar = PlaceHolderImages.find(img => img.id === 'user-avatar-40');
const avatar1 = PlaceHolderImages.find(img => img.id === 'avatar1');
const avatar2 = PlaceHolderImages.find(img => img.id === 'avatar2');
const post1Image = PlaceHolderImages.find(img => img.id === 'post1');

const posts = [
  {
    id: "1",
    author: {
      name: "Jane Doe",
      avatar: avatar1,
    },
    createdAt: "2h ago",
    content: "Just finished the 'Introduction to React' course. It was amazing! Highly recommend it to anyone starting with web development. What should I learn next?",
    image: post1Image,
    likes: 23,
    comments: 5,
  },
  {
    id: "2",
    author: {
      name: "John Smith",
      avatar: avatar2,
    },
    createdAt: "5h ago",
    content: "Struggling a bit with Firestore security rules for a multi-tenant app. Anyone has a good resource or an example to share? The official docs are a bit dense on this specific topic. #firebase #firestore",
    image: null,
    likes: 12,
    comments: 8,
  },
];

function PostComposer() {
    return (
        <Card className="mb-8 rounded-2xl shadow-md">
            <CardContent className="p-4">
                <div className="flex gap-4">
                    <Avatar>
                        <AvatarImage src={userAvatar?.imageUrl} alt={userAvatar?.description} data-ai-hint={userAvatar?.imageHint} />
                        <AvatarFallback>U</AvatarFallback>
                    </Avatar>
                    <div className="w-full">
                        <Textarea 
                            placeholder="What's on your mind?" 
                            className="min-h-[80px] border-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent resize-none p-0" 
                        />
                        <div className="flex justify-between items-center mt-2 pt-2 border-t">
                           <div className="flex gap-1 text-muted-foreground">
                                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary">
                                    <ImageIcon className="w-5 h-5"/>
                                </Button>
                           </div>
                           <Button><Send className="mr-2 h-4 w-4"/>Post</Button>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function PostCard({ post }: { post: (typeof posts)[0] }) {
  return (
    <Card className="mb-6 rounded-2xl shadow-md overflow-hidden">
      <div className="p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarImage src={post.author.avatar?.imageUrl} alt={post.author.avatar?.description} data-ai-hint={post.author.avatar?.imageHint}/>
            <AvatarFallback>{post.author.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-semibold">{post.author.name}</p>
            <p className="text-sm text-muted-foreground">{post.createdAt}</p>
          </div>
        </div>
      </div>
      <div className="px-4 sm:px-5 pb-2">
        <p className="text-foreground/90 whitespace-pre-wrap">{post.content}</p>
      </div>
      {post.image && (
        <div className="px-2 sm:px-4 pt-2 pb-1">
          <NextImage
            src={post.image.imageUrl}
            alt={post.image.description}
            width={600}
            height={400}
            className="rounded-xl object-cover w-full h-auto"
            data-ai-hint={post.image.imageHint}
          />
        </div>
      )}
      <div className="px-2 sm:px-4 py-1 flex justify-between items-center text-muted-foreground">
        <div className="flex gap-1">
            <Button variant="ghost" size="sm" className="flex items-center gap-2 hover:text-primary">
                <Heart className="w-5 h-5"/> {post.likes}
            </Button>
            <Button variant="ghost" size="sm" className="flex items-center gap-2 hover:text-primary">
                <MessageCircle className="w-5 h-5"/> {post.comments}
            </Button>
        </div>
        <Button variant="ghost" size="icon" className="hover:text-primary">
            <Bookmark className="w-5 h-5"/>
        </Button>
      </div>
    </Card>
  );
}

export default function FeedPage() {
  return (
    <div className="max-w-2xl mx-auto">
        <PostComposer />
        <div>
            {posts.map((post) => (
                <PostCard key={post.id} post={post} />
            ))}
        </div>
    </div>
  );
}
