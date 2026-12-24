// Client-side upload optimization. Existing stored files and image URLs are untouched.
const MIN_BYTES = 100 * 1024;
const MAX_SIDE = 960;
const MAX_PIXELS = 20_000_000;
const QUALITY = 0.82;

export function boundedImageSize(width: number, height: number) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
      width <= 0 || height <= 0 || width * height > MAX_PIXELS) return null;
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

// APNG has an acTL chunk before the first IDAT. Preserve animated PNGs and
// malformed/unrecognized files rather than flattening them on accident.
export function isStaticPng(bytes: ArrayBuffer): boolean {
  if (bytes.byteLength < 8) return false;
  const view = new DataView(bytes);
  if (view.getUint32(0) !== 0x89504e47 || view.getUint32(4) !== 0x0d0a1a0a) return false;
  let offset = 8;
  while (offset + 12 <= view.byteLength) {
    const length = view.getUint32(offset);
    if (length > view.byteLength - offset - 12) return false;
    const kind = view.getUint32(offset + 4);
    if (kind === 0x6163544c) return false; // acTL
    if (kind === 0x49444154) return true; // IDAT
    offset += length + 12;
  }
  return false;
}

type Encode = (file: File) => Promise<Blob | null>;

async function encodeWebp(file: File): Promise<Blob | null> {
  if (typeof createImageBitmap !== "function" || typeof document === "undefined") return null;
  const bitmap = await createImageBitmap(file);
  try {
    const dimensions = boundedImageSize(bitmap.width, bitmap.height);
    if (!dimensions) return null;
    const canvas = document.createElement("canvas");
    canvas.width = dimensions.width;
    canvas.height = dimensions.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0, dimensions.width, dimensions.height);
    return await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", QUALITY));
  } finally {
    bitmap.close();
  }
}

export async function optimizeChannelUpload(file: File, encode: Encode = encodeWebp): Promise<File> {
  // GIF and WebP may be animated. Small files are already economical.
  if (file.size < MIN_BYTES || !["image/jpeg", "image/png"].includes(file.type)) return file;
  try {
    if (file.type === "image/png" && !isStaticPng(await file.arrayBuffer())) return file;
    const result = await encode(file);
    if (!result || result.type !== "image/webp" || result.size === 0 || result.size >= file.size) return file;
    return new File([result], file.name.replace(/\.[^.]+$/, "") + ".webp", {
      type: "image/webp", lastModified: file.lastModified,
    });
  } catch {
    // Optional optimization must never prevent an otherwise valid submission.
    return file;
  }
}
