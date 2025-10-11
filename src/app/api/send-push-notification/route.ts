
import { NextRequest, NextResponse } from "next/server";
import { getAdminApp } from "@/lib/firebase-admin";
// Removido: import { collection, getDocs } from "firebase/firestore";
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

        // 1. Buscar todos os tokens FCM da base de dados
        // CORREÇÃO: Usar db.collection() para o SDK de Admin
        const tokensSnapshot = await db.collection("fcm_tokens").get();
        if (tokensSnapshot.empty) {
            await logToFirestore('warn', 'Nenhum token FCM encontrado para enviar notificações push.', 'send-push-notification');
            return NextResponse.json({ message: "Nenhum utilizador para notificar." }, { status: 200 });
        }

        const tokens = tokensSnapshot.docs.map(doc => doc.data().token);
        
        // Remover duplicados, se houver
        const uniqueTokens = [...new Set(tokens)];

        // 2. Construir a mensagem da notificação
        const message = {
            notification: {
                title,
                body: messageBody,
            },
            webpush: {
                fcm_options: {
                    link: link || process.env.NEXT_PUBLIC_APP_URL || '/', // Link para abrir ao clicar
                },
                notification: {
                    icon: '/logo.png', // Ícone da notificação
                }
            },
            tokens: uniqueTokens,
        };

        // 3. Enviar a mensagem para múltiplos dispositivos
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
        await logToFirestore('error', `Falha crítica na API de notificações push: ${errorMessage}`, 'send-push-notification-error');
        
        return NextResponse.json({
            error: `Erro do servidor: ${errorMessage}`
        }, { status: 500 });
    }
}
