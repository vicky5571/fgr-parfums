'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import type { ProductImage } from '../../types/index.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { getPrimaryProductImageIndex } from '../../lib/image-order.ts';

interface ProductGalleryProps {
  images?: ProductImage[];
  productName: string;
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const { t } = useLanguage();

  const displayImages = images && images.length > 0
    ? images
    : [
        {
          id: 'placeholder',
          productId: 'default',
          imageUrl: '/images/products/sello-cendana-01.webp',
          altText: productName,
          displayOrder: 1,
          isPrimary: true,
        },
      ];

  const [selectedIndex, setSelectedIndex] = useState(() => getPrimaryProductImageIndex(displayImages));

  const activeImage = displayImages[selectedIndex] || displayImages[0];

  return (
    <div className="flex flex-col gap-3">
      {/* Full-bleed editorial frame — image sits directly on the page */}
      <div className="relative aspect-4/5 w-full overflow-hidden">
        <Image
          src={activeImage.imageUrl}
          alt={activeImage.altText || productName}
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover object-center transition-opacity duration-300"
          priority
        />
      </div>

      {displayImages.length > 1 && (
        <div className="flex gap-3">
          {displayImages.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`relative aspect-4/3 flex-1 overflow-hidden border-2 transition cursor-pointer ${
                selectedIndex === idx
                  ? 'border-[var(--accent)]'
                  : 'border-transparent opacity-70 hover:opacity-100'
              }`}
              aria-label={t.product.gallery.viewImageAria(idx + 1, productName)}
              aria-pressed={selectedIndex === idx}
            >
              <Image
                src={img.imageUrl}
                alt={img.altText || `${productName} thumbnail ${idx + 1}`}
                fill
                sizes="180px"
                className="object-cover object-center"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
