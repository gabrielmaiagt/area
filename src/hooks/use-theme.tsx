
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { onForegroundMessage } from '@/lib/firebase-messaging';
import { useToast } from './use-toast';

type ThemeMode = "light" | "dark" | "system";
type ThemeColor = "violet" | "green" | "blue" | "orange" | "gray";

interface ThemeContextType {
    themeColor: ThemeColor;
    setThemeColor: (theme: ThemeColor) => void;
    themeMode: ThemeMode;
    setThemeMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
    const { toast } = useToast();
    const [themeColor, setThemeColorState] = useState<ThemeColor>('violet');
    const [themeMode, setThemeModeState] = useState<ThemeMode>('dark');
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
        try {
            const storedColor = localStorage.getItem('app-theme-color') as ThemeColor | null;
            if (storedColor) {
                setThemeColorState(storedColor);
            }
            const storedMode = localStorage.getItem('app-theme-mode') as ThemeMode | null;
            if (storedMode) {
                setThemeModeState(storedMode);
            }
        } catch (error) {
            console.error("Could not access localStorage:", error);
        }
    }, []);

    // Effect to handle foreground notifications
    useEffect(() => {
        if (isMounted) {
            const unsubscribe = onForegroundMessage((payload) => {
                console.log('Foreground message received:', payload);
                if (payload.notification) {
                    toast({
                        title: payload.notification.title,
                        description: payload.notification.body,
                    });
                }
            });
            
            // Cleanup the subscription when the component unmounts
            return () => unsubscribe();
        }
    }, [isMounted, toast]);

    const setThemeColor = useCallback((newTheme: ThemeColor) => {
        try {
            localStorage.setItem('app-theme-color', newTheme);
            setThemeColorState(newTheme);
        } catch (error) {
            console.error("Could not access localStorage:", error);
        }
    }, []);

    const setThemeMode = useCallback((newMode: ThemeMode) => {
        try {
            localStorage.setItem('app-theme-mode', newMode);
            setThemeModeState(newMode);
        } catch (error) {
            console.error("Could not access localStorage:", error);
        }
    }, []);
    
    useEffect(() => {
        if (!isMounted) return;
        // Handle color theme
        document.documentElement.classList.remove('theme-violet', 'theme-green', 'theme-blue', 'theme-orange', 'theme-gray');
        if (themeColor !== 'violet') { // 'violet' is the default and doesn't need a class
            document.documentElement.classList.add(`theme-${themeColor}`);
        }
    }, [themeColor, isMounted]);

    useEffect(() => {
        if (!isMounted) return;
        // Handle light/dark mode
        const root = window.document.documentElement;
        root.classList.remove("light", "dark");

        if (themeMode === "system") {
            const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
            root.classList.add(systemTheme);
            return;
        }

        root.classList.add(themeMode);
    }, [themeMode, isMounted]);

    const value = { themeColor, setThemeColor, themeMode, setThemeMode };
    
    // Add a data attribute to the body for initial render flicker prevention
    useEffect(() => {
      document.body.dataset.themeReady = isMounted ? 'true' : 'false';
    }, [isMounted]);

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
