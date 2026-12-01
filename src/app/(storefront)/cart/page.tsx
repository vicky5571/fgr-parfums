import React from 'react';
import type { Metadata } from 'next';
import { CartView } from '../../../components/cart/CartView.tsx';

export const metadata: Metadata = {
  title: 'Shopping Bag — FGR Parfums',
  description: 'Review your authentic FGR Parfums fragrance order and complete bundle checkout via WhatsApp.',
};

export default function CartPage() {
  return (
    <main className="page-container py-8 sm:py-12 mb-20">
      <CartView />
    </main>
  );
}
