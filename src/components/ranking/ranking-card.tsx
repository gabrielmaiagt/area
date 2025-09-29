
"use client"

import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, Timestamp, doc, getDoc, QueryDocumentSnapshot } from "firebase/firestore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "../ui/avatar";
import { Trophy, Award } from "lucide-react";
import { Skeleton } from "../ui/skeleton";
import Link from "next/link";
import { cn } from "@/lib/utils";


type RankedUser = {
    uid: string;
    totalLikes: number;
    name: string;
    username: string;
    avatarUrl?: string;
};

function RankingSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-1.5">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                    </div>
                </div>
                 <div className="flex items-center gap-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-1.5">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                    </div>
                </div>
                 <div className="flex items-center gap-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-1.5">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}


export function RankingCard() {
    const [ranking, setRanking] = useState<RankedUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchRankingData = async () => {
            setLoading(true);
            setError(null);
            try {
                // 1. Get start of the current month
                const now = new Date();
                const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
                const startOfMonthTimestamp = Timestamp.fromDate(startOfMonth);

                // 2. Query for posts created this month
                const postsQuery = query(
                    collection(db, "posts"),
                    where("createdAt", ">=", startOfMonthTimestamp)
                );
                const postsSnapshot = await getDocs(postsQuery);

                if (postsSnapshot.empty) {
                    setRanking([]);
                    setLoading(false);
                    return;
                }

                // 3. Aggregate likes per user on the client-side
                const likesPerUser: { [uid: string]: number } = {};
                postsSnapshot.forEach((postDoc) => {
                    const post = postDoc.data();
                    const authorId = post.author?.uid;
                    const likeCount = Array.isArray(post.likes) ? post.likes.length : 0;
                    
                    if (authorId) {
                        likesPerUser[authorId] = (likesPerUser[authorId] || 0) + likeCount;
                    }
                });

                // 4. Sort users by likes and get top 3
                const sortedUids = Object.keys(likesPerUser).sort(
                    (a, b) => likesPerUser[b] - likesPerUser[a]
                ).slice(0, 3);
                
                if (sortedUids.length === 0) {
                     setRanking([]);
                     setLoading(false);
                     return;
                }

                // 5. Fetch user data for the top 3
                const usersDataPromises = sortedUids.map(uid => getDoc(doc(db, "users", uid)));
                const usersDataDocs = await Promise.all(usersDataPromises);

                const rankedUsers: RankedUser[] = usersDataDocs
                    .filter(doc => doc.exists())
                    .map(userDoc => {
                        const userData = userDoc.data();
                        const uid = userDoc.id;
                        return {
                            uid,
                            totalLikes: likesPerUser[uid],
                            name: userData?.name || "Usuário",
                            username: userData?.username || "semusuario",
                            avatarUrl: userData?.avatarUrl,
                        };
                    });

                setRanking(rankedUsers);

            } catch (err) {
                console.error("Error fetching ranking data:", err);
                setError("Não foi possível carregar o ranking.");
            } finally {
                setLoading(false);
            }
        };

        fetchRankingData();
    }, []);

    if (loading) {
        return <RankingSkeleton />;
    }
    
    if (error) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="text-destructive">Erro</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">{error}</p>
                </CardContent>
            </Card>
        );
    }


    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Trophy className="text-amber-400" />
                    Ranking do Mês
                </CardTitle>
                <CardDescription>Quem mais se destacou na comunidade este mês.</CardDescription>
            </CardHeader>
            <CardContent>
                {ranking.length > 0 ? (
                    <ol className="space-y-4">
                        {ranking.map((user, index) => {
                            const rankColor = 
                                index === 0 ? "text-amber-400" :
                                index === 1 ? "text-slate-400" :
                                index === 2 ? "text-amber-700" : "text-muted-foreground";

                            return (
                                <li key={user.uid} className="flex items-center gap-4">
                                    <div className="flex flex-col items-center w-6">
                                        <Award className={cn("h-6 w-6", rankColor)} />
                                        <span className={cn("text-xs font-bold", rankColor)}>{index + 1}º</span>
                                    </div>
                                    <Link href={`/${user.username}`} className="flex-1 flex items-center gap-3 group">
                                        <Avatar className="h-10 w-10">
                                            <AvatarImage src={user.avatarUrl} />
                                            <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0">
                                            <p className="font-semibold text-sm truncate group-hover:underline">{user.name}</p>
                                            <p className="text-xs text-muted-foreground">@{user.username}</p>
                                        </div>
                                    </Link>
                                    <div className="text-sm font-bold text-primary">{user.totalLikes} likes</div>
                                </li>
                            );
                        })}
                    </ol>
                ) : (
                    <div className="text-center text-muted-foreground py-4">
                        <p>Ainda não há atividade suficiente este mês para gerar um ranking. Participe!</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
