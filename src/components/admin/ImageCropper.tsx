
"use client"

import { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Crop } from "lucide-react";
import ReactCrop, { type Crop as CropType, centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

interface ImageCropperProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    imgSrc: string;
    onCropComplete: (croppedImageFile: File) => void;
    aspectRatio: number;
    minDimension?: number;
    originalFileName: string;
}

function getCroppedImg(
    image: HTMLImageElement,
    crop: CropType,
    fileName: string
): Promise<File> {
    const canvas = document.createElement("canvas");
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    
    const cropWidth = crop.width || 0;
    const cropHeight = crop.height || 0;
    
    canvas.width = cropWidth;
    canvas.height = cropHeight;
    const ctx = canvas.getContext("2d");

    if (!ctx) {
        return Promise.reject(new Error('Failed to get canvas context'));
    }

    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = cropWidth * pixelRatio;
    canvas.height = cropHeight * pixelRatio;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.imageSmoothingQuality = "high";

    ctx.drawImage(
        image,
        crop.x * scaleX,
        crop.y * scaleY,
        cropWidth * scaleX,
        cropHeight * scaleY,
        0,
        0,
        cropWidth,
        cropHeight
    );

    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    reject(new Error('Canvas is empty'));
                    return;
                }
                const file = new File([blob], fileName, { type: 'image/jpeg', lastModified: Date.now() });
                resolve(file);
            },
            'image/jpeg',
            0.95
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
    const [crop, setCrop] = useState<CropType>();
    
    // Reset crop state when a new image is loaded
    useEffect(() => {
        if (!isOpen) {
            setCrop(undefined);
        }
    }, [isOpen]);

    const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
      const { width, height } = e.currentTarget;
      const crop = makeAspectCrop(
        {
          unit: '%',
          width: 90,
        },
        aspectRatio,
        width,
        height
      );
      const centeredCrop = centerCrop(crop, width, height);
      setCrop(centeredCrop);
    };

    const handleCropConfirm = async () => {
        if (imgRef.current && crop && crop.width && crop.height) {
            try {
                const croppedImageFile = await getCroppedImg(imgRef.current, crop, originalFileName);
                onCropComplete(croppedImageFile);
                setIsOpen(false);
            } catch (error) {
                 console.error("Error cropping image:", error);
                 // Optionally: show a toast notification for the error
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
                            onChange={(c, percentCrop) => setCrop(percentCrop)}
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
                    <Button onClick={handleCropConfirm}><Crop className="mr-2 h-4 w-4" />Confirmar Recorte</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
