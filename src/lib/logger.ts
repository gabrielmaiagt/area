
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

type LogLevel = 'log' | 'warn' | 'error';

// This function can be called from anywhere to log a message to Firestore
export const logToFirestore = async (
  level: LogLevel,
  message: string,
  source?: string,
  data?: object
) => {
  try {
    // Avoid logging during server-side rendering
    if (typeof window === 'undefined') return;

    await addDoc(collection(db, 'app_logs'), {
      level,
      message,
      source: source || 'general',
      timestamp: serverTimestamp(),
      data: data || null,
      userAgent: window.navigator.userAgent,
      url: window.location.href,
    });
  } catch (error) {
    // If logging to Firestore fails, log to the original console to avoid an infinite loop
    console.log(`Failed to log to Firestore: ${ (error as Error).message }`);
  }
};

// Overwrite console methods to also log to Firestore
export const setupLogging = () => {
  if (typeof window === 'undefined' || (window as any).__loggingSetup) {
    return;
  }

  const originalConsoleLog = console.log;
  const originalConsoleWarn = console.warn;
  const originalConsoleError = console.error;

  console.log = (...args: any[]) => {
    originalConsoleLog.apply(console, args);
    const message = args.map(arg => (typeof arg === 'object' ? JSON.stringify(arg) : arg)).join(' ');
    logToFirestore('log', message, 'console.log');
  };

  console.warn = (...args: any[]) => {
    originalConsoleWarn.apply(console, args);
    const message = args.map(arg => (typeof arg === 'object' ? JSON.stringify(arg) : arg)).join(' ');
    logToFirestore('warn', message, 'console.warn');
  };
  
  console.error = (...args: any[]) => {
      originalConsoleError.apply(console, args);
      
      const message = args.map(arg => {
        if (arg instanceof Error) return arg.message;
        if (typeof arg === 'object' && arg !== null) return JSON.stringify(arg);
        return String(arg);
      }).join(' ');

      // HYDRATION ERROR FIX: Do not log hydration errors to Firestore to prevent loops.
      // Next.js uses console.error to report these, and our logger was causing another render issue.
      if (message.includes('Hydration failed')) {
        return;
      }
      
      logToFirestore('error', message, 'console.error');
  };

  (window as any).__loggingSetup = true;
};
