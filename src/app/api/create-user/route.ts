
import { NextResponse, type NextRequest } from 'next/server';
import * as admin from 'firebase-admin';

// Initialize Firebase Admin SDK
// This logic ensures that the SDK is initialized only once.
if (!admin.apps.length) {
  try {
    const serviceAccount: admin.ServiceAccount = {
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      // The replace is crucial for parsing the key from environment variables
      privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
    };

    // Check if all required credentials are provided
    if (serviceAccount.projectId && serviceAccount.clientEmail && serviceAccount.privateKey) {
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
        });
    } else {
        console.error("Firebase Admin Initialization Error: Missing credentials in environment variables.");
    }
  } catch (error: any) {
    console.error("Firebase Admin Initialization Error", error.message);
  }
}

const firestoreAdmin = admin.firestore();
const authAdmin = admin.auth();


export async function POST(req: NextRequest) {
  // 1. Secure the endpoint by checking a secret in the URL query
  const { searchParams } = new URL(req.url);
  const providedSecret = searchParams.get('secret');
  const apiSecret = process.env.API_SECRET_KEY;

  if (!apiSecret || providedSecret !== apiSecret) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  // Check if admin SDK was initialized properly
  if (!admin.apps.length) {
    const errorMessage = "Firebase Admin SDK not initialized. Check server logs for credential errors.";
    console.error(errorMessage);
    return NextResponse.json({ message: errorMessage }, { status: 500 });
  }

  // 2. Get the email from the request body
  const { email, name } = await req.json();

  if (!email) {
    return NextResponse.json({ message: 'Email is required' }, { status: 400 });
  }

  try {
    // 3. Create user in Firebase Authentication
    const defaultPassword = '123456';
    const userRecord = await authAdmin.createUser({
      email,
      password: defaultPassword,
      emailVerified: true,
      displayName: name || email.split('@')[0],
    });

    // 4. Create user document in Firestore
    const userRef = firestoreAdmin.collection('users').doc(userRecord.uid);
    
    await userRef.set({
      uid: userRecord.uid,
      name: name || email.split('@')[0],
      email: email,
      role: email === 'admin@exemplo.com' ? 'Admin' : 'Usuário',
      createdAt: new Date().toISOString(),
      bio: `Bem-vindo ao meu perfil!`,
      avatarId: 'profile-avatar-large',
      likedPosts: [],
      savedPosts: [],
      enrolledCourses: [],
      status: "Ativo",
    });

    return NextResponse.json({
      message: 'User created successfully in Authentication and Firestore',
      uid: userRecord.uid,
    }, { status: 201 });

  } catch (error: any) {
    console.error('Error creating user:', error);
    // Check if user already exists in Firebase Authentication
    if (error.code === 'auth/email-already-exists') {
      try {
        const user = await authAdmin.getUserByEmail(email);
        const userRef = firestoreAdmin.collection('users').doc(user.uid);
        const userDoc = await userRef.get();
        if (!userDoc.exists) {
             await userRef.set({
              uid: user.uid,
              name: name || email.split('@')[0],
              email: email,
              role: email === 'admin@exemplo.com' ? 'Admin' : 'Usuário',
              createdAt: new Date().toISOString(),
              bio: `Bem-vindo ao meu perfil!`,
              avatarId: 'profile-avatar-large',
              likedPosts: [],
              savedPosts: [],
              enrolledCourses: [],
              status: "Ativo",
            });
            return NextResponse.json({ message: 'User existed in Auth, created in Firestore.' }, { status: 200 });
        }
        return NextResponse.json({ message: 'User with this email already exists in Auth and Firestore.' }, { status: 409 });
      } catch (e) {
          return NextResponse.json({ message: 'An unexpected error occurred.', error: (e as Error).message }, { status: 500 });
      }
    }
    return NextResponse.json({ message: 'Internal Server Error', error: error.message }, { status: 500 });
  }
}
