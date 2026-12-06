export function computeResizedDimensions(
  width: number,
  height: number,
  maxDim = 1280
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    return { width: maxDim, height: maxDim };
  }
  if (width <= maxDim && height <= maxDim) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  if (width >= height) {
    const scale = maxDim / width;
    return { width: maxDim, height: Math.max(1, Math.round(height * scale)) };
  }
  const scale = maxDim / height;
  return { width: Math.max(1, Math.round(width * scale)), height: maxDim };
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export async function compressImageFile(
  file: File,
  maxDim = 1280,
  quality = 0.8
): Promise<{ dataUrl: string; width: number; height: number }> {
  const rawUrl = await readAsDataUrl(file);
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { dataUrl: rawUrl, width: maxDim, height: maxDim };
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = rawUrl;
    });

    const dims = computeResizedDimensions(img.naturalWidth || img.width, img.naturalHeight || img.height, maxDim);
    const canvas = document.createElement('canvas');
    canvas.width = dims.width;
    canvas.height = dims.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { dataUrl: rawUrl, width: dims.width, height: dims.height };

    ctx.drawImage(img, 0, 0, dims.width, dims.height);
    const jpegUrl = canvas.toDataURL('image/jpeg', quality);
    return { dataUrl: jpegUrl, width: dims.width, height: dims.height };
  } catch {
    return { dataUrl: rawUrl, width: maxDim, height: maxDim };
  }
}
