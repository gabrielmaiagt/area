
"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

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
    const [themeColor, setThemeColorState] = useState<ThemeColor>('violet');
    const [themeMode, setThemeModeState] = useState<ThemeMode>('dark');

    useEffect(() => {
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

    const setThemeColor = (newTheme: ThemeColor) => {
        try {
            localStorage.setItem('app-theme-color', newTheme);
            setThemeColorState(newTheme);
        } catch (error) {
            console.error("Could not access localStorage:", error);
        }
    };

    const setThemeMode = (newMode: ThemeMode) => {
        try {
            localStorage.setItem('app-theme-mode', newMode);
            setThemeModeState(newMode);
        } catch (error) {
            console.error("Could not access localStorage:", error);
        }
    };
    
    useEffect(() => {
        // Handle color theme
        document.documentElement.classList.remove('theme-violet', 'theme-green', 'theme-blue', 'theme-orange', 'theme-gray');
        if (themeColor !== 'violet') { // 'violet' is the default and doesn't need a class
            document.documentElement.classList.add(`theme-${themeColor}`);
        }
    }, [themeColor]);

    useEffect(() => {
        // Handle light/dark mode
        const root = window.document.documentElement;
        root.classList.remove("light", "dark");

        if (themeMode === "system") {
            const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
            root.classList.add(systemTheme);
            return;
        }

        root.classList.add(themeMode);
    }, [themeMode]);


    const value = { themeColor, setThemeColor, themeMode, setThemeMode };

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
