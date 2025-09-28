
"use client"

import { redirect } from 'next/navigation';
import { use, useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Skeleton } from '@/components/ui/skeleton';

// This is a client component that fetches the current user's username
// and redirects to their profile page.

// TODO: Replace with actual authenticated user ID
const currentUserId = "12345-placeholder"; 

function ProfileRedirect() {
    const [username, setUsername] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    useEffect(() => {
        const fetchUsername = async () => {
            if (!currentUserId) {
                // If there's no user, redirect to login. This is a fallback.
                redirect('/entrar');
                return;
            }

            try {
                const userRef = doc(db, "users", currentUserId);
                const userSnap = await getDoc(userRef);

                if (userSnap.exists()) {
                    const userData = userSnap.data();
                    if (userData.username) {
                        setUsername(userData.username);
                    } else {
                        setError("Nome de usuário não encontrado.");
                    }
                } else {
                    setError("Usuário não encontrado.");
                }
            } catch (err) {
                console.error("Error fetching username for redirect: ", err);
                setError("Erro ao buscar dados do perfil.");
            } finally {
                setLoading(false);
            }
        };
        fetchUsername();
    }, []);

    if (loading) {
        return (
            <div className='flex flex-col items-center justify-center min-h-screen'>
                <Skeleton className='h-8 w-48 mb-2' />
                <Skeleton className='h-6 w-64' />
            </div>
        )
    }

    if (error) {
        // Handle the error, e.g., show a message and a link to go home.
        return (
            <div className='flex flex-col items-center justify-center min-h-screen'>
                <p className='text-destructive'>{error}</p>
                 <a href="/inicio" className='mt-4 underline'>Voltar para o início</a>
            </div>
        )
    }

    if (username) {
        redirect(`/@${username}`);
    }

    // Fallback while redirecting
    return null;
}


export default function MyProfilePage() {
    return <ProfileRedirect />;
}

    
