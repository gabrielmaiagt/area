
"use client"

import { useState } from "react";
import NextImage from "next/image";
import Link from "next/link";
import { doc, updateDoc, arrayUnion, arrayRemove, runTransaction } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Heart, MessageCircle, Bookmark } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useRouter } from "next/navigation";

type Post = {
  id: string;
  author: {
    uid: string;
    name: string;
    avatarId: string;
    avatarUrl?: string;
  };
  createdAt: any; // Can be Firestore Timestamp or string
  content: string;
  image?: string | null;
  likes: string[]; // Array of user UIDs
  commentsCount: number;
  currentUserHasLiked: boolean;
  currentUserHasBookmarked: boolean;
};

interface PostCardProps {
    post: Post;
    currentUserId: string | null;
}

export function PostCard({ post, currentUserId }: PostCardProps) {
  const router = useRouter();
  const [isLiked, setIsLiked] = useState(post.currentUserHasLiked);
  const [isBookmarked, setIsBookmarked] = useState(post.currentUserHasBookmarked);
  const [likeCount, setLikeCount] = useState(post.likes.length);

  const authorAvatar = post.author.avatarUrl ? { imageUrl: post.author.avatarUrl, description: post.author.name, imageHint: "profile picture" } : PlaceHolderImages.find(img => img.id === post.author.avatarId);
  const postImage = post.image ? PlaceHolderImages.find(img => img.id === post.image) : null;
  
  let formattedDate = 'agora';
  if (post.createdAt?.toDate) {
      formattedDate = formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true, locale: ptBR });
  } else if (typeof post.createdAt === 'string') {
      // Fallback for ISO string dates
      formattedDate = formatDistanceToNow(new Date(post.createdAt), { addSuffix: true, locale: ptBR });
  }

  const handleLikeClick = async () => {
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

  const handleBookmarkClick = async () => {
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

  const navigateToPost = () => {
      router.push(`/post/${post.id}`);
  }

  return (
    <Card className="mb-6 rounded-2xl overflow-hidden bg-card/70 backdrop-blur-xl border-border/20">
      <div className="p-4 sm:p-5 cursor-pointer" onClick={navigateToPost}>
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarImage src={authorAvatar?.imageUrl} alt={authorAvatar?.description} data-ai-hint={authorAvatar?.imageHint}/>
            <AvatarFallback>{post.author.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div>
            <Link href={`/perfil/${post.author.uid}`} className="font-semibold hover:underline" onClick={(e) => e.stopPropagation()}>{post.author.name}</Link>
            <p className="text-sm text-muted-foreground">{formattedDate}</p>
          </div>
        </div>
      </div>
      <div className="px-4 sm:px-5 pb-2 cursor-pointer" onClick={navigateToPost}>
        <p className="text-foreground/90 whitespace-pre-wrap">{post.content}</p>
      </div>
      {postImage && (
        <div className="px-2 sm:px-4 pt-2 pb-1 cursor-pointer" onClick={navigateToPost}>
          <NextImage
            src={postImage.imageUrl}
            alt={postImage.description}
            width={600}
            height={400}
            className="rounded-xl object-cover w-full h-auto"
            data-ai-hint={postImage.imageHint}
          />
        </div>
      )}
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
