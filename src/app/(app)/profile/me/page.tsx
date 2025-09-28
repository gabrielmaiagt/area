import { redirect } from 'next/navigation';

export default function MyProfilePage() {
    // TODO: get current user's UID from the authentication session.
    // This is a placeholder UID.
    const uid = '12345-placeholder';
    redirect(`/profile/${uid}`);
}
