"use client";

import { useRef, useState } from "react";
import { ReactCrop, centerCrop, makeAspectCrop, type PercentCrop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ImageCropperProps {
  /** Object URL of the selected file */
  src: string;
  /** Initial shape of the crop area; the user can resize it freely */
  aspect: number;
  onCancel: () => void;
  onCrop: (file: File) => void;
}

const MAX_OUTPUT_WIDTH = 2000;

export function ImageCropper({ src, aspect, onCancel, onCrop }: ImageCropperProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [crop, setCrop] = useState<PercentCrop>();

  const width = Math.round(((crop?.width ?? 0) / 100) * size.width);
  const height = Math.round(((crop?.height ?? 0) / 100) * size.height);

  const apply = () => {
    const img = imgRef.current;
    if (!img || !crop || !width || !height) return;

    const scale = Math.min(1, MAX_OUTPUT_WIDTH / width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#fff"; // JPEG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      img,
      (crop.x / 100) * size.width,
      (crop.y / 100) * size.height,
      width,
      height,
      0,
      0,
      canvas.width,
      canvas.height
    );
    canvas.toBlob(
      (blob) => {
        if (blob) onCrop(new File([blob], "hero.jpg", { type: "image/jpeg" }));
        else toast.error("The image could not be processed");
      },
      "image/jpeg",
      0.9
    );
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Adjust image</DialogTitle>
          <DialogDescription>
            Drag to move the frame and use its handles to change the width and height.
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-center rounded-lg bg-gray-100 p-2">
          <ReactCrop crop={crop} onChange={(_, percent) => setCrop(percent)} keepSelection>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={src}
              alt="Selected"
              className="max-h-[60vh]"
              onError={() => {
                toast.error("This image format is not supported. Please use JPG, PNG or WebP.");
                onCancel();
              }}
              onLoad={(e) => {
                const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                setSize({ width: w, height: h });
                const unit = w / h > aspect ? { height: 100 } : { width: 100 };
                setCrop(
                  centerCrop(makeAspectCrop({ unit: "%", ...unit }, aspect, w, h), w, h)
                );
              }}
            />
          </ReactCrop>
        </div>

        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-gray-500">
            {width} × {height} px
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="h-9 px-4" onClick={onCancel}>
              Cancel
            </Button>
            <Button
              type="button"
              className="h-9 px-4 bg-[#313847] text-white hover:bg-[#3f4d60]"
              disabled={!width || !height}
              onClick={apply}
            >
              Use image
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
