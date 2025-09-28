
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { collection, addDoc, query, where, getDocs, serverTimestamp, doc } from "firebase/firestore";
import { logToFirestore } from "@/lib/logger";

/**
 * Generates a unique username from a given name.
 * It converts the name to lowercase, removes spaces and special characters.
 * If the username already exists, it appends a number until a unique one is found.
 * @param name The full name of the user.
 * @returns A unique username string.
 */
async function generateUniqueUsername(name: string): Promise<string> {
    const baseUsername = name.toLowerCase().replace(/[^a-z0-9]/g, '');
    let username = baseUsername;
    let counter = 1;

    const usersRef = collection(db, "users");

    while (true) {
        const q = query(usersRef, where("username", "==", username));
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) {
            return username; // Username is unique
        }
        // If username exists, append a number and check again
        username = `${baseUsername}${counter}`;
        counter++;
    }
}

/**
 * Handles POST requests for the /api/create-user webhook.
 * Processes incoming webhooks from a payment platform to create new users.
 */
export async function POST(request: NextRequest) {
    let webhookPayload;
    try {
        webhookPayload = await request.json();

        // Log the entire incoming webhook payload for auditing and debugging
        await logToFirestore(
            'log',
            'Webhook received at /api/create-user',
            'webhook-handler',
            webhookPayload
        );

        // The payload seems to be an array with a single object
        const webhookData = Array.isArray(webhookPayload) ? webhookPayload[0] : webhookPayload;
        const eventData = webhookData?.body;

        // We only care about approved purchases
        if (eventData?.event !== 'purchase_approved') {
            return NextResponse.json({ message: "Event not processed." }, { status: 200 });
        }

        const customer = eventData?.data?.customer;
        const customerName = customer?.name;
        const customerEmail = customer?.email;

        if (!customerName || !customerEmail) {
            await logToFirestore('warn', 'Webhook missing customer name or email', 'webhook-handler', { eventData });
            return NextResponse.json({ error: "Missing customer name or email." }, { status: 400 });
        }

        const usersRef = collection(db, "users");
        const q = query(usersRef, where("email", "==", customerEmail));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
             await logToFirestore('log', `User with email ${customerEmail} already exists.`, 'webhook-handler');
             return NextResponse.json({ message: "User already exists." }, { status: 200 });
        }

        // Generate a unique username
        const uniqueUsername = await generateUniqueUsername(customerName);

        // Create new user in Firestore
        await addDoc(usersRef, {
            name: customerName,
            email: customerEmail,
            username: uniqueUsername,
            password: "123456", // WARNING: Storing password in plain text.
            role: "Usuário",
            status: "Ativo",
            createdAt: serverTimestamp(),
            bio: "Bem-vindo(a) ao meu perfil!",
            avatarUrl: null,
            likedPosts: [],
            savedPosts: [],
            enrolledCourses: [],
        });

        await logToFirestore('log', `Successfully created user for ${customerEmail}`, 'webhook-handler');

        return NextResponse.json({ message: "User created successfully." }, { status: 201 });

    } catch (error) {
        const errorMessage = (error instanceof Error) ? error.message : "An unknown error occurred";
        console.error("Webhook processing error:", errorMessage, { source: 'webhook-handler-error' });
        await logToFirestore('error', `Webhook processing failed: ${errorMessage}`, 'webhook-handler-error', {
             error: String(error),
             payload: webhookPayload,
        });

        // Always return a 200 to the webhook provider to prevent retries for failed logic
        return NextResponse.json({ message: "Webhook received, but internal error occurred." }, { status: 200 });
    }
}
