import React from 'react';
import { CartSkeleton } from '../../../components/skeletons/CartSkeleton.tsx';

export default function CartLoading() {
  return (
    <main className="page-container py-8 sm:py-12 mb-20">
      <CartSkeleton />
    </main>
  );
}
