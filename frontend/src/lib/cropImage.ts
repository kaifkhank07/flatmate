export interface SquareCropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

const MAX_OUTPUT_DIMENSION = 800;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.addEventListener("load", () => resolve(img));
    img.addEventListener("error", (err) => reject(err));
    img.src = src;
  });
}

/**
 * Crops the selected pixel region into a 1:1 square image File.
 */
export async function getCroppedSquareImage(
  imageSrc: string,
  pixelCrop: SquareCropArea,
  fileName = "profile-image.jpg",
  outputMimeType: "image/jpeg" | "image/png" | "image/webp" = "image/jpeg"
): Promise<File> {
  const image = await loadImage(imageSrc);

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Could not initialize canvas context for cropping");
  }

  const size = Math.min(
    MAX_OUTPUT_DIMENSION,
    Math.max(1, Math.round(Math.min(pixelCrop.width, pixelCrop.height)))
  );

  canvas.width = size;
  canvas.height = size;

  if (outputMimeType === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    size,
    size
  );

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((result) => resolve(result), outputMimeType, 0.92)
  );

  if (!blob) {
    throw new Error("Failed to export cropped image");
  }

  const baseName = fileName.replace(/\.[^/.]+$/, "") || "profile-image";
  const ext =
    outputMimeType === "image/png"
      ? "png"
      : outputMimeType === "image/webp"
      ? "webp"
      : "jpg";

  return new File([blob], `${baseName}.${ext}`, {
    type: outputMimeType,
    lastModified: Date.now(),
  });
}
