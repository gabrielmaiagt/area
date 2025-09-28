
"use client"

import { redirect } from 'next/navigation';
import { use } from 'react';

// This is a client component, so we can't use top-level async/await
// but we can use React.use() to resolve promises if needed.
// For now, we will use a static UID.

export default function MyProfilePage() {
    // TODO: get current user's UID from the authentication session.
    // This is a placeholder UID.
    const uid = '12345-placeholder';
    redirect(`/perfil/${uid}`);
}

    