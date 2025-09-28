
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
    await addDoc(collection(db, 'app_logs'), {
      level,
      message,
      source: source || 'general',
      timestamp: serverTimestamp(),
      data: data || null,
      userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : 'server',
      url: typeof window !== 'undefined' ? window.location.href : 'server',
    });
  } catch (error) {
    // If logging to Firestore fails, log to the original console to avoid an infinite loop
    console.log(`Failed to log to Firestore: ${ (error as Error).message }`);
  }
};

// Overwrite console methods to also log to Firestore
export const setupLogging = () => {
  if (typeof window !== 'undefined' && !(window as any).__loggingSetup) {
    const originalConsoleLog = console.log;
    const originalConsoleWarn = console.warn;
    const originalConsoleError = console.error;

    console.log = (...args: any[]) => {
      originalConsoleLog.apply(console, args);
      const message = args.map(arg => (typeof arg === 'object' ? JSON.stringify(arg) : arg)).join(' ');
      const source = args.find(arg => arg && arg.source)?.source;
      const data = args.find(arg => arg && typeof arg === 'object' && !arg.source);
      logToFirestore('log', message, source, data);
    };

    console.warn = (...args: any[]) => {
      originalConsoleWarn.apply(console, args);
      const message = args.map(arg => (typeof arg === 'object' ? JSON.stringify(arg) : arg)).join(' ');
      const source = args.find(arg => arg && arg.source)?.source;
      const data = args.find(arg => arg && typeof arg === 'object' && !arg.source);
      logToFirestore('warn', message, source, data);
    };
    
    console.error = (...args: any[]) => {
        originalConsoleError.apply(console, args);
        let message = '';
        let source: string | undefined;
        let data: object | undefined;

        // Try to build a more meaningful message from Error objects
        const errorArg = args.find(arg => arg instanceof Error);
        if (errorArg) {
            message = `${errorArg.name}: ${errorArg.message}`;
            if (errorArg.stack) {
                data = { ...(data || {}), stack: errorArg.stack };
            }
        } else {
             message = args.map(arg => (typeof arg === 'object' ? JSON.stringify(arg) : arg)).join(' ');
        }
        
        const sourceArg = args.find(arg => arg && arg.source);
        if (sourceArg) {
            source = sourceArg.source;
        }

        const dataArg = args.find(arg => arg && typeof arg === 'object' && !arg.source && !(arg instanceof Error));
        if (dataArg) {
             data = { ...(data || {}), ...dataArg };
        }

        logToFirestore('error', message, source, data);
    };

    (window as any).__loggingSetup = true;
  }
};
