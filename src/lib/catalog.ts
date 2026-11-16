import type { Product, WhatsAppConfig } from '../types/index.ts';
import { MOCK_PRODUCTS, DEFAULT_STORE_CONFIG } from './mock-data.ts';

export { DEFAULT_STORE_CONFIG, MOCK_PRODUCTS };

export function getAllProducts(): Product[] {
  return MOCK_PRODUCTS.filter((p) => p.isActive);
}

export function getProductBySlug(slug: string): Product | undefined {
  return MOCK_PRODUCTS.find((p) => p.slug === slug && p.isActive);
}

export function getAllFragranceNotes(): string[] {
  const noteSet = new Set<string>();
  for (const product of MOCK_PRODUCTS) {
    if (!product.isActive || !product.notes) continue;
    product.notes.top.forEach((n) => noteSet.add(n));
    product.notes.middle.forEach((n) => noteSet.add(n));
    product.notes.base.forEach((n) => noteSet.add(n));
  }
  return Array.from(noteSet).sort();
}

export function filterProducts(category?: string, note?: string): Product[] {
  return getAllProducts().filter((product) => {
    if (category && category !== 'ALL' && product.category !== category) {
      return false;
    }
    if (note && note !== 'ALL') {
      if (!product.notes) return false;
      const allProductNotes = [
        ...product.notes.top,
        ...product.notes.middle,
        ...product.notes.base,
      ];
      if (!allProductNotes.includes(note)) {
        return false;
      }
    }
    return true;
  });
}
