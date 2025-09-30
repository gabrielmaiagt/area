
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Theme = "violet" | "green" | "blue" | "orange";

interface ThemeContextType {
    theme: Theme;
    setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [theme, setThemeState] = useState<Theme>('violet');

    useEffect(() => {
        try {
            const storedTheme = localStorage.getItem('app-theme') as Theme | null;
            if (storedTheme) {
                setThemeState(storedTheme);
            }
        } catch (error) {
            console.error("Could not access localStorage:", error);
        }
    }, []);

    const setTheme = (newTheme: Theme) => {
        try {
            localStorage.setItem('app-theme', newTheme);
            setThemeState(newTheme);
        } catch (error) {
            console.error("Could not access localStorage:", error);
        }
    };
    
    useEffect(() => {
        document.documentElement.classList.remove('theme-violet', 'theme-green', 'theme-blue', 'theme-orange');
        if (theme !== 'violet') { // 'violet' is the default and doesn't need a class
            document.documentElement.classList.add(`theme-${theme}`);
        }
    }, [theme]);


    const value = { theme, setTheme };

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
