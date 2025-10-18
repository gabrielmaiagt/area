
import { NextRequest, NextResponse } from "next/server";
import { getAdminApp } from "@/lib/firebase-admin";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { logToFirestore } from "@/lib/logger";

export async function POST(request: NextRequest) {
    try {
        const adminApp = getAdminApp();
        const db = getFirestore(adminApp);
        const messaging = getMessaging(adminApp);

        const body = await request.json();
        const { title, body: messageBody, link } = body;

        if (!title || !messageBody) {
            return NextResponse.json({ error: "Título e corpo da mensagem são obrigatórios." }, { status: 400 });
        }

        const tokensSnapshot = await db.collection("fcm_tokens").get();
        if (tokensSnapshot.empty) {
            await logToFirestore('warn', 'Nenhum token FCM encontrado para enviar notificações push.', 'send-push-notification');
            return NextResponse.json({ message: "Nenhum utilizador para notificar." }, { status: 200 });
        }

        const tokens = tokensSnapshot.docs.map(doc => doc.data().token);
        
        const uniqueTokens = [...new Set(tokens)];

        // Use a URL de produção se disponível, caso contrário, use a de desenvolvimento
        const appUrl = process.env.FIREBASE_APP_HOSTING_URL || process.env.NEXT_PUBLIC_APP_URL || '/';

        // Enviar como uma notificação "data-only" para dar controlo total ao Service Worker.
        const message = {
            data: {
                title,
                body: messageBody,
                icon: 'https://i.postimg.cc/qRMw2F8T/logo-escura.png', // Ícone padrão
                url: link || appUrl, // Link para abrir ao clicar
            },
            tokens: uniqueTokens,
        };

        const batchResponse = await messaging.sendEachForMulticast(message);

        const successCount = batchResponse.successCount;
        const failureCount = batchResponse.failureCount;

        await logToFirestore(
            'log',
            `Notificações push enviadas. Sucesso: ${successCount}, Falha: ${failureCount}`,
            'send-push-notification',
            { successCount, failureCount }
        );
        
        if (failureCount > 0) {
            batchResponse.responses.forEach(resp => {
                if (!resp.success) {
                    console.error('Falha no envio da notificação:', resp.error);
                }
            });
        }

        return NextResponse.json({
            message: `Notificações enviadas. Sucessos: ${successCount}, Falhas: ${failureCount}.`
        }, { status: 200 });

    } catch (error) {
        const errorMessage = (error instanceof Error) ? error.message : "Erro desconhecido";
        console.error("API de Notificação Push Falhou:", error);
        await logToFirestore('error', `Falha crítica na API de notificações push: ${errorMessage}`, 'send-push-notification-error', { error: String(error) });
        
        return NextResponse.json({
            error: `Erro do servidor: ${errorMessage}`
        }, { status: 500 });
    }
}
