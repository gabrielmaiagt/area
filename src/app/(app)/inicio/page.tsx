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
import Link from "next/link";

const userAvatar = PlaceHolderImages.find(img => img.id === 'user-avatar-40');
const avatar1 = PlaceHolderImages.find(img => img.id === 'avatar1');
const avatar2 = PlaceHolderImages.find(img => img.id === 'avatar2');
const post1Image = PlaceHolderImages.find(img => img.id === 'post1');
const promoBanner = PlaceHolderImages.find(img => img.id === 'promo-banner');

const posts = [
  {
    id: "1",
    author: {
      name: "Jane Doe",
      avatar: avatar1,
    },
    createdAt: "Há 2h",
    content: "Acabei de terminar o curso 'Introdução ao React'. Foi incrível! Recomendo muito para quem está começando com desenvolvimento web. O que devo aprender agora?",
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
    createdAt: "Há 5h",
    content: "Estou com um pouco de dificuldade com as regras de segurança do Firestore para um aplicativo multi-tenant. Alguém tem um bom recurso ou um exemplo para compartilhar? A documentação oficial é um pouco densa sobre este tópico específico. #firebase #firestore",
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
                            placeholder="No que você está pensando?" 
                            className="min-h-[80px] border-0 focus-visible:ring-0 focus-visible:ring-offset-0 bg-transparent resize-none p-0" 
                        />
                        <div className="flex justify-between items-center mt-2 pt-2 border-t">
                           <div className="flex gap-1 text-muted-foreground">
                                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary">
                                    <ImageIcon className="w-5 h-5"/>
                                </Button>
                           </div>
                           <Button><Send className="mr-2 h-4 w-4"/>Postar</Button>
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
    <div>
      {promoBanner && (
        <div className="-mx-4 sm:-mx-6 lg:-mx-8 -mt-4 sm:-mt-6 lg:-mt-8 mb-6">
          <Link href="/cursos" className="block w-full h-auto shadow-lg hover:shadow-xl transition-shadow duration-300">
            <NextImage
                src={promoBanner.imageUrl}
                alt={promoBanner.description}
                width={1920}
                height={512}
                className="w-full h-auto max-h-[40vh] md:max-h-[50vh] object-cover"
                data-ai-hint={promoBanner.imageHint}
                priority
            />
          </Link>
        </div>
      )}
      <div className="max-w-2xl mx-auto">
          <PostComposer />
          <div>
              {posts.map((post) => (
                  <PostCard key={post.id} post={post} />
              ))}
          </div>
      </div>
    </div>
  );
}