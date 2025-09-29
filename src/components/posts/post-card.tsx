

"use client"

import { useState } from "react";
import NextImage from "next/image";
import Link from "next/link";
import { doc, updateDoc, arrayUnion, arrayRemove, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Heart, MessageCircle, Bookmark, ArrowLeft, ArrowRight, MoreHorizontal, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useRouter } from "next/navigation";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "../ui/carousel";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "../ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";

type Post = {
  id: string;
  author: {
    uid: string;
    name: string;
    username: string;
    avatarUrl?: string;
  };
  createdAt: any; // Can be Firestore Timestamp or string
  content: string;
  images?: string[];
  likes: string[]; // Array of user UIDs
  commentsCount: number;
  currentUserHasLiked: boolean;
  currentUserHasBookmarked: boolean;
};

interface PostCardProps {
    post: Post;
    currentUserId: string | null;
    currentUserRole?: "Admin" | "Usuário" | "Moderador";
    onPostDeleted?: (postId: string) => void;
}

export function PostCard({ post, currentUserId, currentUserRole, onPostDeleted }: PostCardProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isLiked, setIsLiked] = useState(post.currentUserHasLiked);
  const [isBookmarked, setIsBookmarked] = useState(post.currentUserHasBookmarked);
  const [likeCount, setLikeCount] = useState(post.likes.length);
  
  let formattedDate = 'agora';
  if (post.createdAt?.toDate) {
      formattedDate = formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true, locale: ptBR });
  } else if (typeof post.createdAt === 'string') {
      // Fallback for ISO string dates
      formattedDate = formatDistanceToNow(new Date(post.createdAt), { addSuffix: true, locale: ptBR });
  }

  const handleLikeClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentUserId) return;

    const postRef = doc(db, "posts", post.id);
    const newLikedState = !isLiked;

    // Optimistic UI update
    setIsLiked(newLikedState);
    setLikeCount(prev => newLikedState ? prev + 1 : prev - 1);

    try {
      await updateDoc(postRef, {
        likes: newLikedState ? arrayUnion(currentUserId) : arrayRemove(currentUserId),
      });
    } catch (error) {
      console.error("Like update failed: ", error);
      // Revert optimistic update on failure
      setIsLiked(!newLikedState);
      setLikeCount(prev => !newLikedState ? prev + 1 : prev - 1);
    }
  };

  const handleBookmarkClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!currentUserId) return;

    const userRef = doc(db, "users", currentUserId);
    const newBookmarkedState = !isBookmarked;

    // Optimistic UI update
    setIsBookmarked(newBookmarkedState);

    try {
        await updateDoc(userRef, {
            savedPosts: newBookmarkedState ? arrayUnion(post.id) : arrayRemove(post.id),
        });
    } catch (error) {
        console.error("Error updating bookmarks: ", error);
        // Revert optimistic update
        setIsBookmarked(!newBookmarkedState);
    }
  };

  const handleDeletePost = async () => {
    try {
        await deleteDoc(doc(db, "posts", post.id));
        toast({ title: "Post excluído", description: "A publicação foi removida com sucesso." });
        if(onPostDeleted) {
            onPostDeleted(post.id);
        }
    } catch (error) {
        console.error("Error deleting post:", error);
        toast({ variant: "destructive", title: "Erro ao excluir", description: "Não foi possível remover a publicação." });
    }
  }

  const navigateToPost = () => {
      router.push(`/post/${post.id}`);
  }

  return (
    <Card className="mb-6 rounded-2xl overflow-hidden bg-card/70 backdrop-blur-xl border-border/20 transition-colors hover:border-primary">
      <div className="p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Avatar className="cursor-pointer" onClick={(e) => { e.stopPropagation(); router.push(`/${post.author.username}`); }}>
            <AvatarImage src={post.author.avatarUrl} alt={post.author.name} />
            <AvatarFallback>{post.author.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="flex-1 cursor-pointer" onClick={navigateToPost}>
            <Link href={`/${post.author.username}`} className="font-semibold hover:underline" onClick={(e) => e.stopPropagation()}>{post.author.name}</Link>
            <p className="text-sm text-muted-foreground">@{post.author.username}</p>
          </div>
          <div className="flex items-center gap-1">
            <p className="text-sm text-muted-foreground">{formattedDate}</p>
            {currentUserRole === 'Admin' && (
                 <AlertDialog>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button aria-haspopup="true" size="icon" variant="ghost" className="h-7 w-7" onClick={e => e.stopPropagation()}>
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Opções do post</span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <AlertDialogTrigger asChild>
                                <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" onSelect={e => e.preventDefault()}>
                                    <Trash2 className="mr-2 h-4 w-4" />Excluir
                                </DropdownMenuItem>
                            </AlertDialogTrigger>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <AlertDialogContent onClick={e => e.stopPropagation()}>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                            <AlertDialogDescription>
                                Essa ação não pode ser desfeita. Isso excluirá permanentemente esta publicação.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleDeletePost} className="bg-destructive hover:bg-destructive/90">Excluir</AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            )}
          </div>
        </div>
      </div>
      <div className="cursor-pointer" onClick={navigateToPost}>
        {post.content && (
            <div className="px-4 sm:px-5 pb-2">
                <p className="text-foreground/90 whitespace-pre-wrap">{post.content}</p>
            </div>
        )}
        
        {post.images && post.images.length > 0 && (
            <div className="px-2 sm:px-4 pt-2 pb-1">
                {post.images.length === 1 ? (
                    <NextImage
                        src={post.images[0]}
                        alt="Post image"
                        width={600}
                        height={400}
                        className="rounded-xl object-cover w-full h-auto"
                    />
                ) : (
                    <Carousel className="w-full" opts={{ loop: true }} onClick={e => e.stopPropagation()}>
                        <CarouselContent>
                            {post.images.map((image, index) => (
                            <CarouselItem key={index}>
                                <div className="aspect-video relative">
                                    <NextImage
                                        src={image}
                                        alt={`Post image ${index + 1}`}
                                        fill
                                        className="object-contain rounded-xl"
                                    />
                                </div>
                            </CarouselItem>
                            ))}
                        </CarouselContent>
                        <CarouselPrevious className="left-2" />
                        <CarouselNext className="right-2" />
                    </Carousel>
                )}
            </div>
        )}
      </div>

      <div className="px-2 sm:px-4 py-1 flex justify-between items-center text-muted-foreground">
        <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={handleLikeClick} className={cn("flex items-center gap-2 hover:text-primary", isLiked && "text-primary")}>
                <Heart className={cn("w-5 h-5", isLiked && "fill-current")} /> {likeCount}
            </Button>
             <Button asChild variant="ghost" size="sm" className="flex items-center gap-2 hover:text-primary">
                <Link href={`/post/${post.id}`}>
                    <MessageCircle className="w-5 h-5"/> {post.commentsCount}
                </Link>
            </Button>
        </div>
        <Button variant="ghost" size="icon" onClick={handleBookmarkClick} className={cn("hover:text-primary", isBookmarked && "text-primary")}>
            <Bookmark className={cn("w-5 h-5", isBookmarked && "fill-current")} />
        </Button>
      </div>
    </Card>
  );
}
