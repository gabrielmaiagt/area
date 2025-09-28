import { NextResponse, type NextRequest } from 'next/server';
import { firestoreAdmin, authAdmin } from '@/lib/firebase-admin';

export async function POST(req: NextRequest) {
  // 1. Secure the endpoint by checking a secret in the URL query
  const { searchParams } = new URL(req.url);
  const providedSecret = searchParams.get('secret');
  const apiSecret = process.env.API_SECRET_KEY;

  if (!apiSecret || providedSecret !== apiSecret) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  // 2. Get the email from the request body
  const { email, name } = await req.json();

  if (!email) {
    return NextResponse.json({ message: 'Email is required' }, { status: 400 });
  }

  try {
    // 3. Create user in Firebase Authentication
    // This handles the login credentials (email/password)
    const defaultPassword = '123456';
    const userRecord = await authAdmin().createUser({
      email,
      password: defaultPassword,
      emailVerified: true,
      displayName: name || email.split('@')[0], // Use provided name or generate one from email
    });

    // 4. Create user document in Firestore, linked by the UID from Authentication
    // This handles all other application-specific data (profile, courses, etc.)
    const userRef = firestoreAdmin().collection('users').doc(userRecord.uid);
    
    // Check if a document with this UID already exists (unlikely, but good practice)
    const userDoc = await userRef.get();
    if (userDoc.exists) {
        // If it exists, maybe just update it or do nothing. For now, we'll return a conflict error.
        return NextResponse.json({ message: 'User already exists in Firestore.' }, { status: 409 });
    }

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
        // If user exists in Auth but not Firestore, maybe we just create the Firestore doc.
        // For this seed script, let's just log it and move on.
        const user = await authAdmin().getUserByEmail(email);
        const userRef = firestoreAdmin().collection('users').doc(user.uid);
        const userDoc = await userRef.get();
        if (!userDoc.exists) {
            // User exists in auth, but not in firestore, let's create it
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

      } catch (e) {
          // Ignore inner error
      }
      return NextResponse.json({ message: 'User with this email already exists.' }, { status: 409 });
    }
    return NextResponse.json({ message: 'Internal Server Error', error: error.message }, { status: 500 });
  }
}
