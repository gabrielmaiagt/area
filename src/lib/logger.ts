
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
    const isServer = typeof window === 'undefined';

    const logData: any = {
      level,
      message,
      source: source || 'general',
      timestamp: serverTimestamp(),
      data: data || null,
      environment: isServer ? 'server' : 'client',
    };

    if (!isServer) {
        logData.userAgent = window.navigator.userAgent;
        logData.url = window.location.href;
    }
    
    // The client-side `db` instance from 'firebase/firestore' is used here.
    // The API routes which are server-side will need to use the Admin SDK.
    // This function as-is works for client-side logging.
    // Server-side logging needs its own implementation or a modified one.
    // Let's assume for now this function is primarily used on the client.
    await addDoc(collection(db, 'app_logs'), logData);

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
  };

  console.warn = (...args: any[]) => {
    originalConsoleWarn.apply(console, args);
  };
  
  console.error = (...args: any[]) => {
      originalConsoleError.apply(console, args);
      
      const message = args.map(arg => {
        if (arg instanceof Error) return arg.message;
        if (typeof arg === 'object' && arg !== null) return JSON.stringify(arg);
        return String(arg);
      }).join(' ');

      if (message.includes('Hydration failed')) {
        return;
      }
  };

  (window as any).__loggingSetup = true;
};
