import React from 'react';
import type { Metadata } from 'next';
import { Header } from '../../components/common/Header.tsx';
import { SiteFooter } from '../../components/common/SiteFooter.tsx';
import { CartView } from '../../components/cart/CartView.tsx';

export const metadata: Metadata = {
  title: 'Shopping Bag — FGR Parfums',
  description: 'Review your authentic FGR Parfums fragrance order and complete bundle checkout via WhatsApp.',
};

export default function CartPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora storefront-aurora-cart text-[var(--ink)] transition-colors">
      <Header showBackLink />

      <main className="page-container py-8 sm:py-12">
        <CartView />
      </main>

      <SiteFooter className="mt-20" />
    </div>
  );
}
