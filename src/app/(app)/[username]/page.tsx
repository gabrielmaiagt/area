import { collection, query, where, getDocs, doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { ProfileClientPage } from "./client-page";
import { notFound } from 'next/navigation';

async function getProfileData(username: string) {
    if (!username) return null;

    const usersRef = collection(db, "users");
    const userQuery = query(usersRef, where("username", "==", username));
    const userSnapshot = await getDocs(userQuery);

    if (userSnapshot.empty) {
        return null;
    }

    const userDoc = userSnapshot.docs[0];
    const userData = userDoc.data();
    const uid = userDoc.id;

    const postsQuery = query(collection(db, "posts"), where("author.uid", "==", uid));
    const postsSnapshot = await getDocs(postsQuery);
    
    const threadsQuery = query(collection(db, "forum_threads"), where("author.uid", "==", uid));
    const threadsSnapshot = await getDocs(threadsQuery);
    
    const followers = userData.followers || [];

    return {
        id: uid,
        name: userData.name || "Usuário",
        username: userData.username || "semusuario",
        bio: userData.bio || "Sem biografia.",
        avatarUrl: userData.avatarUrl,
        followers: followers,
        following: userData.following || [],
        likedPosts: userData.likedPosts || [],
        savedPosts: userData.savedPosts || [],
        enrolledCourses: userData.enrolledCourses || [],
        postCount: postsSnapshot.size,
        threadCount: threadsSnapshot.size,
    };
}


export default async function ProfilePage({ params }: { params: { username: string } }) {
    const { username } = params;
    
    const userProfile = await getProfileData(username);

    if (!userProfile) {
        notFound();
    }

    return <ProfileClientPage initialUser={userProfile} />;
}
