import React from 'react';
import { ProductDetailSkeleton } from '../../../../components/skeletons/ProductDetailSkeleton.tsx';

export default function ProductDetailLoading() {
  return (
    <main className="page-container py-8 sm:py-12 mb-20">
      <ProductDetailSkeleton />
    </main>
  );
}
