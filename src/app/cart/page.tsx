import React from 'react';
import type { Metadata } from 'next';
import { Header } from '../../components/common/Header.tsx';
import { CartView } from '../../components/cart/CartView.tsx';

export const metadata: Metadata = {
  title: 'Keranjang Belanja — FRG Parfume',
  description: 'Ringkasan pesanan wewangian autentik FRG Parfume dan pemesanan bundle via WhatsApp.',
};

export default function CartPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora storefront-aurora-cart text-[var(--ink)] transition-colors">
      <Header showBackLink />

      <main className="page-container py-8 sm:py-12">
        <CartView />
      </main>

      <footer className="mt-20 border-t border-[var(--line)] bg-[var(--surface)] py-10 text-center text-xs text-[var(--muted)] font-sans">
        <div className="page-container">
          <p>&copy; 2026 FRG Parfume. All rights reserved. Authentic Haute Perfumery.</p>
        </div>
      </footer>
    </div>
  );
}
