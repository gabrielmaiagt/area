import { NextResponse, type NextRequest } from 'next/server';
import { firestoreAdmin, authAdmin } from '@/lib/firebase-admin';

export async function POST(req: NextRequest) {
  // 1. Secure the endpoint
  const authorization = req.headers.get('Authorization');
  const apiSecret = process.env.API_SECRET_KEY;

  if (!apiSecret || authorization !== `Bearer ${apiSecret}`) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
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
      displayName: name || email.split('@')[0], // Use provided name or generate one from email
    });

    // 4. Create user document in Firestore
    const userRef = firestoreAdmin.collection('users').doc(userRecord.uid);
    await userRef.set({
      uid: userRecord.uid,
      name: name || email.split('@')[0],
      email: email,
      role: 'Usuário',
      createdAt: new Date().toISOString(),
      bio: `Bem-vindo ao meu perfil!`,
      avatarId: 'profile-avatar-large',
      likedPosts: [],
      savedPosts: [],
    });

    return NextResponse.json({
      message: 'User created successfully',
      uid: userRecord.uid,
    }, { status: 201 });

  } catch (error: any) {
    console.error('Error creating user:', error);
    // Check if user already exists
    if (error.code === 'auth/email-already-exists') {
      return NextResponse.json({ message: 'User already exists' }, { status: 409 });
    }
    return NextResponse.json({ message: 'Internal Server Error', error: error.message }, { status: 500 });
  }
}
