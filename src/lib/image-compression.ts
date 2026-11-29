export const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_UPLOAD_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGE_EDGE_PX = 1600;
export const DEFAULT_WEBP_QUALITY = 0.82;

export type AcceptedImageKind = 'jpeg' | 'png' | 'webp' | 'svg';
export type ImageCompressionErrorCode = 'INVALID_FORMAT' | 'RAW_TOO_LARGE' | 'UPLOAD_TOO_LARGE' | 'DECODE_FAILED';

export interface CompressedImageResult {
  file: Blob;
  contentType: string;
  extension: string;
  wasCompressed: boolean;
}

export class ImageCompressionError extends Error {
  readonly code: ImageCompressionErrorCode;
  constructor(code: ImageCompressionErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'ImageCompressionError';
    this.code = code;
  }
}

const MIME_TO_KIND: Record<string, AcceptedImageKind> = {
  'image/jpeg': 'jpeg',
  'image/jpg': 'jpeg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
};

const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  svg: 'image/svg+xml',
};

/** Classify an accepted image file by MIME type, falling back to extension when MIME is empty. */
export function classifyAcceptedImageFile(file: { name: string; type: string }): AcceptedImageKind | null {
  const mime = file.type.trim().toLowerCase();
  if (mime) return MIME_TO_KIND[mime] ?? null;
  const name = file.name.trim().toLowerCase();
  if (/\.(jpe?g)$/.test(name)) return 'jpeg';
  if (/\.png$/.test(name)) return 'png';
  if (/\.webp$/.test(name)) return 'webp';
  if (/\.svg$/.test(name)) return 'svg';
  return null;
}

/** Scale dimensions proportionally so the longest edge stays within maxEdge without upscaling. */
export function computeTargetDimensions(width: number, height: number, maxEdge = MAX_IMAGE_EDGE_PX): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) };
  }
  const scale = maxEdge / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Derive clean storage file extension and normalized MIME type for upload. */
export function buildCompressedUploadMeta(originalName: string, contentType: string, fallbackExt: string): { extension: string; contentType: string } {
  const mime = contentType.trim().toLowerCase();
  if (mime === 'image/webp') return { extension: 'webp', contentType: 'image/webp' };
  if (mime === 'image/svg+xml') return { extension: 'svg', contentType: 'image/svg+xml' };
  const rawExt = originalName.trim().toLowerCase().split('.').pop() ?? '';
  const safeFallback = EXT_TO_MIME[fallbackExt.toLowerCase()] ? fallbackExt.toLowerCase() : 'png';
  const extension = EXT_TO_MIME[rawExt] ? rawExt : safeFallback;
  const normalizedMime = mime === 'image/jpg' ? 'image/jpeg' : mime || EXT_TO_MIME[extension];
  return { extension, contentType: normalizedMime };
}

async function decodeImageSource(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; release: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() };
    } catch { /* Fall back to HTMLImageElement if imageOrientation option is unsupported */ }
  }
  if (typeof Image === 'undefined' || typeof URL.createObjectURL !== 'function') {
    throw new ImageCompressionError('DECODE_FAILED', 'Image decoding unavailable.');
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new ImageCompressionError('DECODE_FAILED', 'Failed to decode image.'));
      el.src = url;
    });
    return { source: img, width: img.naturalWidth || img.width, height: img.naturalHeight || img.height, release: () => URL.revokeObjectURL(url) };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err instanceof ImageCompressionError ? err : new ImageCompressionError('DECODE_FAILED');
  }
}

/** Validate, resize, and WebP-compress an image file client-side before upload. */
export async function compressImageForUpload(file: File, options?: { maxEdge?: number; quality?: number }): Promise<CompressedImageResult> {
  const kind = classifyAcceptedImageFile(file);
  if (!kind) throw new ImageCompressionError('INVALID_FORMAT');
  if (file.size > MAX_RAW_IMAGE_BYTES) throw new ImageCompressionError('RAW_TOO_LARGE');

  if (kind === 'svg') {
    if (file.size > MAX_UPLOAD_IMAGE_BYTES) throw new ImageCompressionError('UPLOAD_TOO_LARGE');
    return { file, ...buildCompressedUploadMeta(file.name, 'image/svg+xml', 'svg'), wasCompressed: false };
  }

  const decoded = await decodeImageSource(file);
  try {
    if (decoded.width <= 0 || decoded.height <= 0) {
      throw new ImageCompressionError('DECODE_FAILED', 'Image has invalid dimensions.');
    }
    const target = computeTargetDimensions(decoded.width, decoded.height, options?.maxEdge ?? MAX_IMAGE_EDGE_PX);
    if (typeof document === 'undefined') throw new ImageCompressionError('DECODE_FAILED');
    const canvas = document.createElement('canvas');
    canvas.width = target.width;
    canvas.height = target.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new ImageCompressionError('DECODE_FAILED');
    ctx.drawImage(decoded.source, 0, 0, target.width, target.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((out) => resolve(out), 'image/webp', options?.quality ?? DEFAULT_WEBP_QUALITY)
    );
    const webpBlob = blob && blob.type === 'image/webp' ? blob : null;
    const resized = target.width < decoded.width || target.height < decoded.height;

    if (!webpBlob || (kind === 'webp' && webpBlob.size >= file.size && !resized)) {
      if (file.size > MAX_UPLOAD_IMAGE_BYTES) throw new ImageCompressionError('UPLOAD_TOO_LARGE');
      const meta = buildCompressedUploadMeta(file.name, file.type, kind === 'jpeg' ? 'jpg' : kind);
      return { file, ...meta, wasCompressed: false };
    }
    if (webpBlob.size > MAX_UPLOAD_IMAGE_BYTES) throw new ImageCompressionError('UPLOAD_TOO_LARGE');
    return { file: webpBlob, contentType: 'image/webp', extension: 'webp', wasCompressed: true };
  } finally {
    decoded.release();
  }
}
