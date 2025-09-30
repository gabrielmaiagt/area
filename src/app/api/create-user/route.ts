
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { collection, addDoc, query, where, getDocs, serverTimestamp, doc, updateDoc, arrayUnion } from "firebase/firestore";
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
 * Processes incoming webhooks from a payment platform to create new users and enroll them in courses.
 */
export async function POST(request: NextRequest) {
    let webhookPayload;
    try {
        webhookPayload = await request.json();
        
        // Log the entire received payload for debugging
        await logToFirestore(
            'log',
            'Webhook received at /api/create-user',
            'webhook-handler',
            { receivedPayload: webhookPayload }
        );

        // --- Security Check: Verify Webhook Secret ---
        // IMPORTANT: For production, store this secret in an environment variable!
        const EXPECTED_SECRET = "fb0b3eb7-c82c-4f35-a797-cc0bbf2f0c7f";
        const receivedSecret = webhookPayload?.secret;

        if (receivedSecret !== EXPECTED_SECRET) {
             await logToFirestore(
                'error',
                'Invalid webhook secret received. Access denied.',
                'webhook-security',
                { receivedSecret: receivedSecret || 'Not provided' }
            );
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        
        // Check for the correct event type
        if (webhookPayload?.event !== 'purchase_approved') {
             await logToFirestore('log', `Webhook event '${webhookPayload?.event}' ignored.`, 'webhook-handler', { event: webhookPayload?.event });
            return NextResponse.json({ message: "Event not processed." }, { status: 200 });
        }

        const eventData = webhookPayload?.data;
        const customer = eventData?.customer;
        const product = eventData?.product;

        if (!customer?.name || !customer?.email) {
            await logToFirestore('error', 'Webhook payload is missing customer name or email.', 'webhook-handler', { receivedData: eventData });
            // Still return 200 to prevent webhook retries for non-critical logic errors
            return NextResponse.json({ error: "Missing customer name or email." }, { status: 200 });
        }

        const customerName = customer.name;
        const customerEmail = customer.email;
        const usersRef = collection(db, "users");
        const q = query(usersRef, where("email", "==", customerEmail));
        const querySnapshot = await getDocs(q);

        let userId: string;
        let isNewUser = false;

        if (querySnapshot.empty) {
            const uniqueUsername = await generateUniqueUsername(customerName);
            const newUserDoc = await addDoc(usersRef, {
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
            userId = newUserDoc.id;
            isNewUser = true;
            await logToFirestore('log', `Successfully created user for ${customerEmail} with ID ${userId}`, 'webhook-handler');
        } else {
             userId = querySnapshot.docs[0].id;
             await logToFirestore('log', `User with email ${customerEmail} already exists with ID ${userId}.`, 'webhook-handler');
        }

        // --- Course Enrollment Logic ---
        const productName = product?.name;

        if (productName) {
            await logToFirestore('log', `Looking for course with name: "${productName}"`, 'webhook-handler', { productName });
            
            const coursesRef = collection(db, "courses");
            const courseQuery = query(coursesRef, where("title", "==", productName), where("status", "==", "Publicado"));
            const courseSnapshot = await getDocs(courseQuery);

            if (!courseSnapshot.empty) {
                const courseDoc = courseSnapshot.docs[0];
                const courseId = courseDoc.id;

                const userRef = doc(db, "users", userId);
                await updateDoc(userRef, {
                    enrolledCourses: arrayUnion(courseId)
                });

                await logToFirestore('log', `User ${userId} successfully enrolled in course ${courseId} (${productName}).`, 'webhook-handler');
            } else {
                 await logToFirestore('warn', `Product "${productName}" was purchased, but no matching published course was found.`, 'webhook-handler', { productName });
            }
        } else {
             await logToFirestore('log', 'No product information found in webhook for course enrollment.', 'webhook-handler', { product });
        }
        // --- End Course Enrollment Logic ---

        return NextResponse.json({ message: `User ${isNewUser ? 'created' : 'found'} and processed successfully.` }, { status: isNewUser ? 201 : 200 });

    } catch (error) {
        const errorMessage = (error instanceof Error) ? error.message : "An unknown error occurred";
        
         await logToFirestore(
            'error', 
            `CRITICAL: Webhook processing failed: ${errorMessage}`, 
            'webhook-handler-error',
            { 
                payload: webhookPayload,
                error: String(error)
            }
        );

        // Always return a 200 to the webhook provider to prevent retries for failed logic
        return NextResponse.json({ message: "Webhook received, but an internal error occurred." }, { status: 200 });
    }
}
