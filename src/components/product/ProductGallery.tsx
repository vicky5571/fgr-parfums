'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import type { ProductImage } from '../../types/index.ts';

interface ProductGalleryProps {
  images?: ProductImage[];
  productName: string;
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const displayImages = images && images.length > 0
    ? images
    : [
        {
          id: 'placeholder',
          productId: 'default',
          imageUrl: '/images/products/santal-royal.svg',
          altText: productName,
          displayOrder: 1,
          isPrimary: true,
        },
      ];

  const activeImage = displayImages[selectedIndex] || displayImages[0];

  return (
    <div className="flex flex-col gap-4">
      <div className="relative aspect-4/5 w-full overflow-hidden rounded-3xl border border-neutral-800 bg-neutral-900/60 p-8 flex items-center justify-center shadow-2xl">
        <Image
          src={activeImage.imageUrl}
          alt={activeImage.altText || productName}
          width={400}
          height={500}
          className="h-full w-full object-contain transition duration-300"
          priority
        />
      </div>

      {displayImages.length > 1 && (
        <div className="flex items-center gap-3 overflow-x-auto pb-2">
          {displayImages.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`relative h-20 w-16 shrink-0 overflow-hidden rounded-xl border p-2 transition cursor-pointer ${
                selectedIndex === idx
                  ? 'border-amber-400 bg-neutral-900 shadow-md shadow-amber-500/10'
                  : 'border-neutral-800 bg-neutral-950 opacity-60 hover:opacity-100 hover:border-neutral-700'
              }`}
            >
              <Image
                src={img.imageUrl}
                alt={img.altText || `${productName} thumbnail ${idx + 1}`}
                width={60}
                height={75}
                className="h-full w-full object-contain"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
