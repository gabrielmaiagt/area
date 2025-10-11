
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, where, documentId, addDoc, serverTimestamp } from "firebase/firestore";
import nodemailer from "nodemailer";
import { getAuth } from "firebase-admin/auth";
import { getAdminApp } from "@/lib/firebase-admin";

interface ImageAttachment {
    filename: string;
    content: string;
    contentType: string;
    cid: string;
}

// Helper para enviar e-mails
async function sendBulkEmail(recipients: string[], subject: string, htmlMessage: string, image?: ImageAttachment) {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.warn('EMAIL_USER ou EMAIL_PASS não estão configurados. O envio de e-mail foi ignorado.');
        throw new Error('As credenciais de e-mail não estão configuradas no servidor.');
    }

    const transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: Number(process.env.EMAIL_PORT || 587),
        secure: false,
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });
    
    const attachments = image ? [{
        filename: image.filename,
        content: image.content,
        encoding: 'base64',
        contentType: image.contentType,
        cid: image.cid,
    }] : [];

    const mailOptions = {
        from: `"Fluxo de Páginas" <${process.env.EMAIL_FROM || process.env.EMAIL_USER}>`,
        bcc: recipients, // Use BCC para proteger a privacidade dos utilizadores
        subject: subject,
        html: htmlMessage,
        attachments: attachments,
    };

    try {
        // @ts-ignore
        await transporter.sendMail(mailOptions);
        console.log(`Bulk email sent successfully to ${recipients.length} users.`);
    } catch (error) {
        console.error("Nodemailer error:", error);
        const errorMessage = (error instanceof Error) ? error.message : "An unknown error occurred during email sending";
        throw new Error(`Falha no envio do email: ${errorMessage}`);
    }
}


export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { subject, message, userIds, image } = body;

        if (!subject || !message) {
            return NextResponse.json({ error: "Assunto e mensagem são obrigatórios." }, { status: 400 });
        }
        
        // Simples verificação de segurança. Numa app real, usaria a autenticação do Next.js/Firebase Admin SDK
        const adminApp = getAdminApp();
        const authToken = request.headers.get('Authorization')?.split('Bearer ')[1];
        // Este é um espaço reservado. A autenticação real do administrador deve ser implementada aqui.

        const usersRef = collection(db, "users");
        let q;
        let targetDescription = "Todos os usuários";

        if (Array.isArray(userIds) && userIds.length > 0) {
            // Fetch only selected users
            q = query(usersRef, where(documentId(), "in", userIds));
            targetDescription = `${userIds.length} usuário(s) selecionado(s)`;
        } else {
            // Fetch all users
            q = query(usersRef);
        }

        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return NextResponse.json({ message: "Nenhum utilizador encontrado para enviar e-mail." }, { status: 200 });
        }

        const recipientEmails = querySnapshot.docs.map(doc => doc.data().email).filter(email => !!email);

        if (recipientEmails.length === 0) {
            return NextResponse.json({ message: "Nenhum utilizador com e-mail válido encontrado." }, { status: 200 });
        }
        
        let imageAttachment: ImageAttachment | undefined;
        if (image) {
            imageAttachment = {
                filename: image.filename,
                content: image.content,
                contentType: image.contentType,
                cid: 'email-image' // Unique ID for embedding
            };
        }

        await sendBulkEmail(recipientEmails, subject, message, imageAttachment);

        // Log the sent email to history
        await addDoc(collection(db, 'email_history'), {
            subject,
            message,
            recipientCount: recipientEmails.length,
            sentAt: serverTimestamp(),
            target: targetDescription,
        });

        return NextResponse.json({ 
            message: `${recipientEmails.length} e-mails foram colocados na fila para envio.` 
        }, { status: 200 });

    } catch (error) {
        const errorMessage = (error instanceof Error) ? error.message : "An unknown error occurred";
        console.error("Bulk email API failed:", error);
        return NextResponse.json({ 
            message: "Ocorreu um erro no servidor ao tentar enviar os e-mails.",
            error: errorMessage 
        }, { status: 500 });
    }
}
