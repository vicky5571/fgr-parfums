import { compressImageForUpload, ImageCompressionError } from './image-compression.ts';
import { isSupabaseConfigured } from './supabase/env.ts';

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to read image preview.'));
    };
    reader.onerror = () => reject(new Error('Failed to read image preview.'));
    reader.readAsDataURL(blob);
  });
}

/** Compress an admin image file client-side and upload to Supabase Storage (or Data URL offline). */
export async function uploadAdminImageFile(
  file: File,
  folder: 'products' | 'journal',
  prefix = ''
): Promise<string> {
  const compressed = await compressImageForUpload(file);

  if (!isSupabaseConfigured()) {
    return readBlobAsDataUrl(compressed.file);
  }

  const { createClient } = await import('./supabase/client.ts');
  const supabase = createClient();
  const suffix = Math.random().toString(36).substring(2, 8);
  const filePath = `${folder}/${prefix}${Date.now()}-${suffix}.${compressed.extension}`;

  const { error: uploadErr } = await supabase.storage
    .from('product-images')
    .upload(filePath, compressed.file, {
      cacheControl: '3600',
      contentType: compressed.contentType,
      upsert: false,
    });

  if (uploadErr) {
    throw new Error(uploadErr.message);
  }

  const { data: publicData } = supabase.storage.from('product-images').getPublicUrl(filePath);
  return publicData.publicUrl;
}

/** Map compression or upload errors into localized admin alert strings. */
export function resolveImageUploadError(
  err: unknown,
  messages: {
    tooLarge: string;
    invalidFormat: string;
    formatFallback: (msg: string) => string;
  }
): string {
  if (err instanceof ImageCompressionError) {
    const isSizeErr = err.code === 'RAW_TOO_LARGE' || err.code === 'UPLOAD_TOO_LARGE';
    return isSizeErr ? messages.tooLarge : messages.invalidFormat;
  }
  return messages.formatFallback(err instanceof Error ? err.message : '');
}
