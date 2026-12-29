"use client";

import { useRef, useState } from "react";
import { Loader2, RefreshCw, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ImageCropper } from "@/components/shared/image-cropper";
import { tripsApi } from "@/lib/api";
import type { TripAsset } from "@/lib/trip-form";

// Shape of the trip header in the traveler app
const RECOMMENDED = { width: 1600, height: 1000 };

interface HeroImageFieldProps {
  value: TripAsset | null;
  onChange: (value: TripAsset | null) => void;
  trackUpload: <T>(upload: Promise<T>) => Promise<T>;
}

export function HeroImageField({ value, onChange, trackUpload }: HeroImageFieldProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const closeCropper = () => {
    if (source) URL.revokeObjectURL(source);
    setSource(null);
  };

  const upload = async (file: File) => {
    closeCropper();
    setUploading(true);
    try {
      onChange(await trackUpload(tripsApi.uploadAsset(file)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload the image");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <Label className="text-sm font-medium">Upload Hero Image (optional)</Label>
          <p className="mt-1 text-xs text-gray-500">
            Recommended size: {RECOMMENDED.width} × {RECOMMENDED.height} px. Any other size can be
            adjusted after you select it.
          </p>
        </div>
        {value && !uploading && (
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-8 px-3 gap-1"
              onClick={() => fileRef.current?.click()}
            >
              <RefreshCw size={14} /> Change
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-8 px-3 gap-1 text-red-500 hover:text-red-600"
              onClick={() => onChange(null)}
            >
              <Trash2 size={14} /> Delete image
            </Button>
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={uploading}
        aria-label="Select hero image"
        onClick={() => fileRef.current?.click()}
        className="mt-2 w-full border-2 border-dashed border-gray-200 rounded-xl h-48 flex flex-col items-center justify-center hover:border-[#313847] transition-colors overflow-hidden bg-gray-50/40"
      >
        {uploading ? (
          <>
            <Loader2 className="animate-spin text-[#D4A646] mb-1" size={24} />
            <span className="text-sm text-gray-500">Uploading...</span>
          </>
        ) : value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value.url} alt="Hero" className="w-full h-full object-contain" />
        ) : (
          <>
            <Upload className="text-[#D4A646] mb-1" size={24} />
            <span className="text-sm text-gray-500">Upload Photo</span>
            <span className="text-xs text-gray-400">png, jpeg, jpg, webp</span>
          </>
        )}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) setSource(URL.createObjectURL(file));
          e.target.value = ""; // allow selecting the same file again
        }}
      />

      {source && (
        <ImageCropper
          src={source}
          aspect={RECOMMENDED.width / RECOMMENDED.height}
          onCancel={closeCropper}
          onCrop={upload}
        />
      )}
    </div>
  );
}
