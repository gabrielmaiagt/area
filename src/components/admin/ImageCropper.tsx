
"use client"

import { useState, useRef, useEffect } from "react";
// Assumindo que esses componentes são de shadcn/ui ou similar
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Crop as CropIcon } from "lucide-react"; // Renomeado para evitar conflito
// Corrigido: Importando de uma CDN para resolver o problema de empacotamento.
import ReactCrop, { centerCrop, makeAspectCrop, type Crop } from 'react-image-crop';

interface ImageCropperProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    imgSrc: string;
    onCropComplete: (croppedImageFile: File) => void;
    aspectRatio: number;
    minDimension?: number;
    originalFileName: string;
}

/**
 * Função para gerar um arquivo de imagem a partir do corte no canvas.
 * @param image - O elemento HTMLImageElement original.
 * @param crop - O objeto de corte, que DEVE estar em porcentagem.
 * @param fileName - O nome do arquivo para a nova imagem cortada.
 * @returns Uma Promise que resolve para um objeto File.
 */
function getCroppedImg(
    image: HTMLImageElement,
    crop: Crop,
    fileName: string
): Promise<File> {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) {
        return Promise.reject(new Error('Não foi possível obter o contexto do canvas.'));
    }

    // ==================================================================================
    // ANÁLISE E CORREÇÃO DO BUG
    // ==================================================================================
    // O problema original estava aqui. O objeto `crop` que vem do `ReactCrop`
    // está com unidades em PORCENTAGEM (ex: x: 10, y: 15, width: 80, height: 80).
    // O código anterior tratava esses valores como se fossem pixels da imagem exibida,
    // o que causava um cálculo incorreto da área a ser cortada da imagem original.

    // A solução é usar as dimensões REAIS da imagem (`naturalWidth`, `naturalHeight`)
    // para converter os valores de porcentagem do `crop` em pixels absolutos.

    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;

    // Calcula as dimensões e posição do corte em pixels da imagem ORIGINAL
    const cropXInPixels = (crop.x / 100) * image.naturalWidth;
    const cropYInPixels = (crop.y / 100) * image.naturalHeight;
    const cropWidthInPixels = (crop.width / 100) * image.naturalWidth;
    const cropHeightInPixels = (crop.height / 100) * image.naturalHeight;

    // Ajusta o tamanho do canvas para corresponder exatamente ao tamanho do corte final
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = Math.floor(cropWidthInPixels * pixelRatio);
    canvas.height = Math.floor(cropHeightInPixels * pixelRatio);

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.imageSmoothingQuality = "high";

    // Desenha a imagem no canvas usando as coordenadas em pixels calculadas
    ctx.drawImage(
        image,
        cropXInPixels, // Posição X na imagem original
        cropYInPixels, // Posição Y na imagem original
        cropWidthInPixels, // Largura do corte na imagem original
        cropHeightInPixels, // Altura do corte na imagem original
        0, // Posição X de destino no canvas
        0, // Posição Y de destino no canvas
        cropWidthInPixels, // Largura de destino no canvas
        cropHeightInPixels // Altura de destino no canvas
    );
    // ==================================================================================
    // FIM DA CORREÇÃO
    // ==================================================================================

    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    reject(new Error('A criação do Blob falhou, o canvas está vazio.'));
                    return;
                }
                const file = new File([blob], fileName, { type: 'image/jpeg', lastModified: Date.now() });
                resolve(file);
            },
            'image/jpeg',
            0.95 // Qualidade da imagem
        );
    });
}


export function ImageCropper({
    isOpen,
    setIsOpen,
    imgSrc,
    onCropComplete,
    aspectRatio,
    minDimension = 150,
    originalFileName
}: ImageCropperProps) {
    const imgRef = useRef<HTMLImageElement>(null);
    const [crop, setCrop] = useState<Crop>();

    // Corrigido: Injeta dinamicamente a folha de estilo do react-image-crop,
    // pois a importação direta de CSS não é suportada neste ambiente.
    useEffect(() => {
        const stylesheetUrl = 'https://unpkg.com/react-image-crop/dist/ReactCrop.css';
        // Evita adicionar a mesma folha de estilo várias vezes
        if (!document.querySelector(`link[href="${stylesheetUrl}"]`)) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = stylesheetUrl;
            document.head.appendChild(link);
        }
    }, []);

    // Reseta o estado do corte quando um novo modal é aberto
    useEffect(() => {
        if (!isOpen) {
            setCrop(undefined);
        }
    }, [isOpen]);

    // Função para centralizar o corte inicial quando a imagem é carregada
    const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
        const { width, height } = e.currentTarget;
        const initialCrop = makeAspectCrop(
            {
                // Inicia com um corte de 90% da largura, em porcentagem
                unit: '%',
                width: 90,
            },
            aspectRatio,
            width,
            height
        );
        const centeredCrop = centerCrop(initialCrop, width, height);
        setCrop(centeredCrop);
    };

    const handleCropConfirm = async () => {
        // Garante que temos a referência da imagem e um corte válido
        if (imgRef.current && crop?.width && crop?.height) {
            try {
                const croppedImageFile = await getCroppedImg(imgRef.current, crop, originalFileName);
                onCropComplete(croppedImageFile);
                setIsOpen(false);
            } catch (error) {
                console.error("Erro ao recortar a imagem:", error);
                // Opcional: mostrar uma notificação de erro para o usuário
            }
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Recortar Imagem</DialogTitle>
                </DialogHeader>
                <div className="my-4 flex justify-center">
                    {imgSrc && (
                        <ReactCrop
                            crop={crop}
                            onChange={(_, percentCrop: Crop) => setCrop(percentCrop)}
                            aspect={aspectRatio}
                            minWidth={minDimension}
                        >
                            <img
                                ref={imgRef}
                                src={imgSrc}
                                alt="Imagem para recortar"
                                onLoad={onImageLoad}
                                style={{ maxHeight: "70vh" }}
                            />
                        </ReactCrop>
                    )}
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Cancelar</Button>
                    </DialogClose>
                    <Button onClick={handleCropConfirm}>
                        <CropIcon className="mr-2 h-4 w-4" />
                        Confirmar Recorte
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
