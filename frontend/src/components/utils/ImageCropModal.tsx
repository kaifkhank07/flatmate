"use client";

import React, { useState, useCallback } from "react";
import Cropper, { Area } from "react-easy-crop";
import { X, ZoomIn, ZoomOut, RotateCcw, Loader2, Check, Crop } from "lucide-react";
import { getCroppedSquareImage } from "@/lib/cropImage";

interface ImageCropModalProps {
  open: boolean;
  imageSrc: string | null;
  fileName?: string;
  mimeType?: "image/jpeg" | "image/png" | "image/webp";
  cropShape?: "rect" | "round";
  onCancel: () => void;
  onCropComplete: (croppedFile: File) => void;
}

interface ImageCropDialogContentProps {
  imageSrc: string;
  fileName: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  cropShape: "rect" | "round";
  onCancel: () => void;
  onCropComplete: (croppedFile: File) => void;
}

function ImageCropDialogContent({
  imageSrc,
  fileName,
  mimeType,
  cropShape,
  onCancel,
  onCropComplete,
}: ImageCropDialogContentProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCropComplete = useCallback((_croppedArea: Area, areaPixels: Area) => {
    setCroppedAreaPixels(areaPixels);
  }, []);

  const handleReset = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
  };

  const handleConfirm = async () => {
    if (!croppedAreaPixels) return;

    setIsProcessing(true);
    setError(null);

    try {
      const croppedFile = await getCroppedSquareImage(
        imageSrc,
        croppedAreaPixels,
        fileName,
        mimeType
      );
      onCropComplete(croppedFile);
    } catch (err) {
      console.error("Image crop failed:", err);
      setError("Failed to crop image. Please try another photo.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in-0 duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="image-crop-title"
    >
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crop className="w-4 h-4 text-[#0066F9]" />
            <h3 id="image-crop-title" className="text-base font-semibold text-gray-900">
              Crop Profile Photo (1:1)
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isProcessing}
            aria-label="Close crop dialog"
            className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1:1 Square Crop Area */}
        <div className="relative w-full aspect-square max-h-[360px] bg-slate-900">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={1}
            cropShape={cropShape}
            showGrid={cropShape === "rect"}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={handleCropComplete}
          />
        </div>

        {/* Zoom Controls */}
        <div className="px-5 py-4 space-y-3 bg-gray-50/70 border-t border-gray-100">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out"
              className="p-1.5 rounded-full text-gray-500 hover:text-[#0066F9] hover:bg-blue-50 transition-colors cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>

            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              aria-label="Zoom"
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 accent-[#0066F9] cursor-pointer"
            />

            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in"
              className="p-1.5 rounded-full text-gray-500 hover:text-[#0066F9] hover:bg-blue-50 transition-colors cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleReset}
              title="Reset crop"
              aria-label="Reset crop"
              className="p-1.5 rounded-full text-gray-500 hover:text-gray-800 hover:bg-gray-200/70 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-gray-500 text-center">
            Drag to reposition and zoom to fit inside the square frame.
          </p>

          {error && (
            <p className="text-xs text-red-600 text-center font-medium">{error}</p>
          )}
        </div>

        {/* Actions */}
        <div className="px-5 py-3.5 border-t border-gray-100 flex items-center justify-end gap-2.5 bg-white">
          <button
            type="button"
            onClick={onCancel}
            disabled={isProcessing}
            className="px-4 py-2 rounded-full text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isProcessing || !croppedAreaPixels}
            className="px-5 py-2 rounded-full text-sm font-medium text-white bg-[#0066F9] hover:bg-[#0055D4] transition-colors shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Cropping…</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Apply Crop</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ImageCropModal({
  open,
  imageSrc,
  fileName = "profile-image.jpg",
  mimeType = "image/jpeg",
  cropShape = "round",
  onCancel,
  onCropComplete,
}: ImageCropModalProps) {
  if (!open || !imageSrc) return null;

  return (
    <ImageCropDialogContent
      key={imageSrc}
      imageSrc={imageSrc}
      fileName={fileName}
      mimeType={mimeType}
      cropShape={cropShape}
      onCancel={onCancel}
      onCropComplete={onCropComplete}
    />
  );
}
