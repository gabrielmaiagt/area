
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { collection, addDoc, query, where, getDocs, serverTimestamp, doc, updateDoc, arrayUnion } from "firebase/firestore";
import { logToFirestore } from "@/lib/logger";
import nodemailer from "nodemailer";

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

async function sendWelcomeEmail({ name, email, password }: { name: string; email: string; password?: string }) {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        const warning = 'EMAIL_USER ou EMAIL_PASS não estão configurados. O envio de e-mail foi ignorado.';
        console.warn(warning);
        await logToFirestore('warn', warning, 'email-service');
        // We throw here so the API response indicates the configuration issue
        throw new Error(warning);
    }

    const transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: Number(process.env.EMAIL_PORT || 587),
        secure: false, // Use 'true' for port 465, 'false' for all other ports
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });
    
    // Use a URL de produção se disponível, caso contrário, use a de desenvolvimento
    const appUrl = process.env.FIREBASE_APP_HOSTING_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    const emailHtml = `
        <div style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
            <h1 style="color: #6a0dad;">Bem-vindo(a) ao Fluxo de Páginas!</h1>
            <p>Olá ${name},</p>
            <p>Sua conta foi criada com sucesso. Abaixo estão os seus detalhes de login:</p>
            <div style="background-color: #f4f4f4; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <p style="margin: 0;"><strong>Login:</strong> ${email}</p>
                ${password ? `<p style="margin: 5px 0 0 0;"><strong>Senha:</strong> ${password}</p>` : ''}
            </div>
            <p>Clique no botão abaixo para entrar na sua área de membros e começar a explorar.</p>
            <a href="${appUrl}/entrar" style="background-color: #6a0dad; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 10px;">
                Entrar na Área de Membros
            </a>
            <p style="margin-top: 30px; font-size: 12px; color: #888;">
                Se você não se inscreveu, por favor ignore este e-mail.
            </p>
        </div>
    `;

    const mailOptions = {
        from: `"Fluxo de Páginas" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
        to: email,
        subject: "Bem-vindo(a) ao Fluxo de Páginas - Seus Dados de Acesso",
        html: emailHtml,
    };

    try {
        await transporter.sendMail(mailOptions);
        await logToFirestore('log', `Welcome email sent to ${email}.`, 'email-service');
    } catch (error) {
        // Log the detailed error to the console for immediate debugging
        console.error("Nodemailer error:", error);
        
        const errorMessage = (error instanceof Error) ? error.message : "An unknown error occurred during email sending";
        await logToFirestore('error', `Failed to send email to ${email}: ${errorMessage}`, 'email-service', { error: String(error) });
        // Re-throw the error to be caught by the main handler
        throw new Error(`Falha no envio do email: ${errorMessage}`);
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
        const tempPassword = "123456"; // Plaintext password

        if (querySnapshot.empty) {
            const uniqueUsername = await generateUniqueUsername(customerName);
            const newUserDoc = await addDoc(usersRef, {
                name: customerName,
                email: customerEmail,
                username: uniqueUsername,
                password: tempPassword, // WARNING: Storing password in plain text.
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

            // Send welcome email for new user
            await sendWelcomeEmail({ name: customerName, email: customerEmail, password: tempPassword });
            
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

        if (isNewUser) {
             return NextResponse.json({ 
                message: `Usuário ${customerName} criado com sucesso, com o ${customerEmail}, e o email de boas vindas foi enviado com sucesso.` 
            }, { status: 201 });
        } else {
             return NextResponse.json({ 
                message: `Utilizador ${customerName} (${customerEmail}) já existia e foi processado com sucesso.` 
            }, { status: 200 });
        }


    } catch (error) {
        const errorMessage = (error instanceof Error) ? error.message : "An unknown error occurred";
        
        // Log the detailed error to the console for immediate debugging
        console.error("Webhook processing failed:", error);

        await logToFirestore(
            'error', 
            `CRITICAL: Webhook processing failed: ${errorMessage}`, 
            'webhook-handler-error',
            { 
                payload: webhookPayload, // Log the received payload on error
                error: String(error)
            }
        );

        // Return a more descriptive error in the response for easier debugging
        return NextResponse.json(
            { 
                message: "O webhook foi recebido, mas ocorreu um erro interno.",
                error: errorMessage
            }, 
            { status: 500 } // Use 500 to indicate a server-side failure
        );
    }
}
