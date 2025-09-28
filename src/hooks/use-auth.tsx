
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface AuthContextType {
    currentUserId: string | null;
    login: (userId: string) => void;
    logout: () => void;
    loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        try {
            const storedUserId = localStorage.getItem('currentUserId');
            if (storedUserId) {
                setCurrentUserId(storedUserId);
            }
        } catch (error) {
            console.error("Could not access localStorage:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    const login = (userId: string) => {
        try {
            localStorage.setItem('currentUserId', userId);
            setCurrentUserId(userId);
        } catch (error) {
            console.error("Could not access localStorage:", error);
        }
    };

    const logout = () => {
        try {
            localStorage.removeItem('currentUserId');
            setCurrentUserId(null);
        } catch (error) {
            console.error("Could not access localStorage:", error);
        }
    };

    const value = { currentUserId, login, logout, loading };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
