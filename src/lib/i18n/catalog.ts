import type { AppLanguage, NoteLayer } from '../../types/index.ts';

export const NOTE_STORY_FALLBACK_PARAGRAPH: Record<AppLanguage, Record<NoteLayer, string>> = {
  en: {
    top: 'The initial impression that greets the senses before unfolding — bright, fleeting, and vivid on the skin.',
    middle: 'The defining heart of the composition that emerges after the opening, shaping the core narrative of the scent.',
    base: 'A warm lingering trail that rests close to the skin, settling gracefully after the bright top facets fade.',
  },
  id: {
    top: 'Kesan pertama yang menyapa sebelum aroma mulai berkembang — segar, singkat, dan mudah dikenali di kulit.',
    middle: 'Karakter utama wewangian yang mengambil alih setelah pembukaan, membentuk jantung cerita aroma ini.',
    base: 'Jejak hangat yang tinggal lama di kulit, perlahan mengendap setelah lapisan atas memudar.',
  },
};

export interface CatalogMessages {
  hero: {
    eyebrow: string;
    title: string;
    description: string;
  };
  viewer: {
    sectionEyebrow: string;
    sectionTitle: string;
    foundCount: (count: number) => string;
    emptyState: string;
    resetAll: string;
  };
  search: {
    placeholder: string;
    ariaLabel: string;
    clearAria: string;
  };
  noteFilter: {
    heading: string;
    resetNote: string;
    allNotes: string;
    showLess: string;
    showMore: (count: number) => string;
  };
  card: {
    fromPrefix: string;
    viewProduct: string;
    preOrderFlag: string;
    outOfStockFlag: string;
    editProductAria: (name: string) => string;
  };
}

export const CATALOG_DICTIONARY: Record<AppLanguage, CatalogMessages> = {
  en: {
    hero: {
      eyebrow: 'Haute Parfumerie · Fragrance Catalog',
      title: 'Explore Every Composition',
      description:
        'Artisanal fragrances composed from curated botanical raw materials across the archipelago and beyond. Each flacon is produced in small batches in pure Eau de Parfum concentration.',
    },
    viewer: {
      sectionEyebrow: 'Showcase',
      sectionTitle: 'Fragrance Catalog',
      foundCount: (count: number) => `${count} fragrance${count === 1 ? '' : 's'} found`,
      emptyState: 'No fragrances match the selected search keywords or filters.',
      resetAll: 'Reset search and filters',
    },
    search: {
      placeholder: 'Search fragrances, scents, or pyramid notes...',
      ariaLabel: 'Search fragrances in catalog',
      clearAria: 'Clear search query',
    },
    noteFilter: {
      heading: 'Explore by Note',
      resetNote: 'Reset note',
      allNotes: 'All Notes',
      showLess: 'Show fewer notes \u2191',
      showMore: (count: number) => `Show ${count} more notes \u2193`,
    },
    card: {
      fromPrefix: 'From ',
      viewProduct: 'View product',
      preOrderFlag: '[PO]',
      outOfStockFlag: '[Out of Stock]',
      editProductAria: (name: string) => `Edit ${name} in backoffice`,
    },
  },
  id: {
    hero: {
      eyebrow: 'Haute Parfumerie · Katalog Wewangian',
      title: 'Eksplorasi Seluruh Formula',
      description:
        'Wewangian artisanal yang diracik dari bahan baku terpilih Nusantara dan dunia. Setiap botol diproduksi dalam jumlah terbatas dengan konsentrasi Eau de Parfum murni.',
    },
    viewer: {
      sectionEyebrow: 'Etalase',
      sectionTitle: 'Katalog Wewangian',
      foundCount: (count: number) => `${count} wewangian ditemukan`,
      emptyState: 'Tidak ada wewangian yang cocok dengan kata kunci atau filter yang dipilih.',
      resetAll: 'Reset pencarian dan filter',
    },
    search: {
      placeholder: 'Cari wewangian, aroma, atau piramida notes...',
      ariaLabel: 'Cari wewangian di katalog',
      clearAria: 'Hapus kata kunci pencarian',
    },
    noteFilter: {
      heading: 'Telusuri Aroma',
      resetNote: 'Reset aroma',
      allNotes: 'Semua Note',
      showLess: 'Tampilkan lebih sedikit \u2191',
      showMore: (count: number) => `Tampilkan ${count} aroma lainnya \u2193`,
    },
    card: {
      fromPrefix: 'Mulai ',
      viewProduct: 'Lihat produk',
      preOrderFlag: '[PO]',
      outOfStockFlag: '[Habis]',
      editProductAria: (name: string) => `Edit ${name} di backoffice`,
    },
  },
};
