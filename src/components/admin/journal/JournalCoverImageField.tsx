'use client';

import React from 'react';
import Image from 'next/image';

interface JournalCoverImageFieldProps {
  coverImage: string;
  isUploading: boolean;
  onCoverImageChange: (url: string) => void;
  onImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function JournalCoverImageField({
  coverImage,
  isUploading,
  onCoverImageChange,
  onImageUpload,
}: JournalCoverImageFieldProps) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 backdrop-blur-sm">
      <h2 className="font-serif text-lg font-semibold text-neutral-100">Cover Visual Artikel</h2>
      <div className="flex flex-col sm:flex-row items-start gap-6">
        <div className="relative h-36 w-full sm:w-56 shrink-0 overflow-hidden rounded-xl border border-neutral-800 bg-neutral-950">
          <Image src={coverImage} alt="Preview" fill sizes="224px" className="object-cover" />
        </div>
        <div className="flex flex-col gap-3 flex-1 w-full">
          <div className="flex flex-col gap-1">
            <label className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
              Unggah File Gambar (Maks 5MB)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={onImageUpload}
              disabled={isUploading}
              className="text-xs text-neutral-400 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-800 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-neutral-200 hover:file:bg-neutral-700 cursor-pointer"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-mono text-[11px] uppercase tracking-wider text-neutral-400">
              Atau Masukkan URL Gambar
            </label>
            <input
              type="text"
              value={coverImage}
              onChange={(e) => onCoverImageChange(e.target.value)}
              placeholder="/images/products/sello-cendana-01.jpeg"
              className="rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-2 text-xs text-neutral-100 placeholder-neutral-600 focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
