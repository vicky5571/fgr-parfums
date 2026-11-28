'use client';

import React, { useState } from 'react';
import Image from 'next/image';

export interface FormImageItem {
  id?: string;
  imageUrl: string;
  altText?: string;
  displayOrder: number;
  isPrimary: boolean;
}

interface ImageUploaderProps {
  images: FormImageItem[];
  onChange: (images: FormImageItem[]) => void;
}

export function ImageUploader({ images, onChange }: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);

    // 1. Validasi ukuran (maks 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Ukuran file maksimal 5MB.');
      return;
    }

    // 2. Validasi tipe file
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
    if (!allowedTypes.includes(file.type)) {
      setUploadError('Format file harus JPEG, PNG, WebP, atau SVG.');
      return;
    }

    setUploading(true);

    try {
      let finalUrl = '';
      const isSupabaseConfigured = Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      );

      if (isSupabaseConfigured) {
        const { createClient } = await import('../../../lib/supabase/client.ts');
        const supabase = createClient();
        const ext = file.name.split('.').pop() || 'png';
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
        const filePath = `products/${fileName}`;

        const { error: uploadErr } = await supabase.storage
          .from('product-images')
          .upload(filePath, file, { cacheControl: '3600', upsert: false });

        if (uploadErr) {
          throw new Error(uploadErr.message);
        }

        const { data: publicData } = supabase.storage
          .from('product-images')
          .getPublicUrl(filePath);

        finalUrl = publicData.publicUrl;
      } else {
        // Fallback: Data URL reader untuk dev/mock
        finalUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      }

      const nextOrder = images.length + 1;
      const isFirst = images.length === 0;

      const newImageItem: FormImageItem = {
        imageUrl: finalUrl,
        altText: file.name,
        displayOrder: nextOrder,
        isPrimary: isFirst,
      };

      onChange([...images, newImageItem]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengunggah foto.';
      setUploadError(msg);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  function handleSetPrimary(idx: number) {
    const updated = images.map((img, i) => ({
      ...img,
      isPrimary: i === idx,
    }));
    onChange(updated);
  }

  function handleRemoveImage(idx: number) {
    const updated = images.filter((_, i) => i !== idx);
    // Pastikan jika gambar utama dihapus, gambar pertama jadi primary
    if (updated.length > 0 && !updated.some((img) => img.isPrimary)) {
      updated[0].isPrimary = true;
    }
    onChange(updated);
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] [box-shadow:var(--panel-shadow)] p-6 backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
        <div>
          <h3 className="font-serif text-base font-bold text-[var(--ink)]">
            4. Foto & Kemasan Produk
          </h3>
          <p className="text-xs text-[var(--muted)]">Unggah foto botol wewangian ke Supabase Storage.</p>
        </div>
      </div>

      {uploadError && (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]">
          {uploadError}
        </div>
      )}

      {/* Grid Images */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {images.map((img, idx) => (
          <div
            key={idx}
            className={`group relative aspect-4/5 overflow-hidden rounded-2xl border p-2 bg-[var(--bg)] transition ${
              img.isPrimary ? 'border-[var(--gold)]' : 'border-[var(--line)]'
            }`}
          >
            <Image
              src={img.imageUrl}
              alt={img.altText || `Product Image ${idx + 1}`}
              width={160}
              height={200}
              className="h-full w-full object-contain"
            />

            <div className="absolute top-2 left-2">
              <button
                type="button"
                onClick={() => handleSetPrimary(idx)}
                className={`rounded-md px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                  img.isPrimary
                    ? 'bg-[var(--gold)] text-[var(--gold-ink)]'
                    : 'bg-[var(--surface)]/90 text-[var(--muted)] hover:text-[var(--gold-strong)]'
                }`}
              >
                {img.isPrimary ? 'Utama' : 'Set Utama'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleRemoveImage(idx)}
              className="absolute top-2 right-2 rounded-md bg-[var(--surface)]/90 p-1 text-[var(--muted)] hover:text-[var(--danger-text)] cursor-pointer"
            >
              &times;
            </button>
          </div>
        ))}

        {/* Upload Trigger Box */}
        <label className="flex aspect-4/5 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--control-line)] bg-[var(--bg)] p-4 text-center cursor-pointer transition hover:border-[var(--gold)] hover:bg-[var(--surface-hover)]">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/svg+xml"
            onChange={handleFileSelect}
            disabled={uploading}
            className="hidden"
          />
          {uploading ? (
            <svg className="w-6 h-6 animate-spin text-[var(--muted)] mb-1" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
          ) : (
            <span className="text-2xl text-[var(--muted)] mb-1">+</span>
          )}
          <span className="text-xs font-semibold text-[var(--ink)]">
            {uploading ? 'Mengunggah...' : 'Upload Foto'}
          </span>
          <span className="mt-1 text-[10px] text-[var(--muted)]">Maks. 5MB (JPG, PNG, WebP)</span>
        </label>
      </div>
    </div>
  );
}
