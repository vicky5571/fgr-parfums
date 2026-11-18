import React from 'react';
import type { Metadata } from 'next';
import { Header } from '../../components/common/Header.tsx';
import { ApothecaryTicker } from '../../components/common/ApothecaryTicker.tsx';
import { DEFAULT_STORE_CONFIG } from '../../lib/mock-data.ts';
import { generateBespokeInquiryUrl } from '../../lib/whatsapp.ts';

export const metadata: Metadata = {
  title: 'Bespoke Perfumery — FRG Parfume',
  description: 'Layanan personalisasi wewangian privat. Formula aroma kustom diracik tangan eksklusif untuk Anda.',
};

const BESPOKE_STEPS = [
  {
    number: '01',
    title: 'Olfactive Interview',
    tagline: 'Eksplorasi Narasi & Memori',
    description:
      'Sesi konsultasi privat untuk memetakan afinitas aroma, memori personal, iklim penggunaan, serta intensitas sillage yang Anda dambakan.',
  },
  {
    number: '02',
    title: 'Accord Architecture',
    tagline: 'Peracikan Tiga Formula Awal',
    description:
      'Master perfumer kami meracik tiga kandidat formula unik menggunakan konsentrat bahan mentah alami terbaik dari distilasi lokal dan global.',
  },
  {
    number: '03',
    title: 'Maturation & Skin Trial',
    tagline: 'Uji Evolusi Kimia Kulit',
    description:
      'Sampel maserasi diuji langsung pada kulit Anda selama 7 hari untuk mengamati evolusi aroma sepanjang hari sebelum penetapan formula final.',
  },
  {
    number: '04',
    title: 'The Private Bottle',
    tagline: 'Pembotolan & Sertifikasi Unik',
    description:
      'Wewangian final dikemas dalam botol 50ml berukirkan inisial Anda, dilengkapi buku resep formula pribadi yang diarsipkan seumur hidup.',
  },
];

export default function BespokePage() {
  const whatsappUrl = generateBespokeInquiryUrl(DEFAULT_STORE_CONFIG);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors">
      <Header />
      <ApothecaryTicker />

      <main className="w-full pb-24">
        {/* Editorial Bespoke Hero */}
        <section className="border-b border-[var(--line)] py-16 sm:py-24">
          <div className="page-container">
            <div className="max-w-3xl">
              <div className="flex items-center gap-3 mb-6">
                <span className="h-px w-8 bg-amber-500" />
                <span className="font-mono text-xs uppercase tracking-[0.25em] text-amber-500 font-medium">
                  Layanan Personalisasi Aroma Privat
                </span>
              </div>
              <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-normal leading-[1.05] tracking-tight text-[var(--ink)]">
                Bespoke Perfumery.
              </h1>
              <p className="mt-6 font-sans text-base sm:text-lg text-[var(--muted)] font-light leading-relaxed">
                Sebuah karya seni cair yang diciptakan hanya untuk satu orang di dunia. Kami merancang formula personal yang menyatu dengan kimia tubuh Anda, menjadi tanda tangan aroma yang tak tergantikan.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-amber-500 px-8 py-3.5 text-sm font-semibold text-neutral-950 transition hover:bg-amber-400 shadow-md cursor-pointer inline-flex items-center gap-2"
                >
                  Jadwalkan Konsultasi VIP →
                </a>
                <span className="font-mono text-xs uppercase tracking-wider text-[var(--muted)] border border-[var(--line)] px-5 py-3.5 rounded-full">
                  Slot Terbatas per Bulan
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 4-Step Formulation Process */}
        <section className="py-20 border-b border-[var(--line)]">
          <div className="page-container">
            <div className="mb-14">
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-[var(--muted)] block mb-2">
                Metodologi Kreasi
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[var(--ink)] font-normal">
                Empat Tahap Menuju Aroma Pribadi
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {BESPOKE_STEPS.map((step) => (
                <div
                  key={step.number}
                  className="flex flex-col border border-[var(--line)] bg-[var(--surface)] p-8 rounded-2xl relative"
                >
                  <span className="font-mono text-3xl font-light text-amber-500 mb-6 block">
                    {step.number}
                  </span>
                  <h3 className="font-serif text-xl font-normal text-[var(--ink)] mb-2">
                    {step.title}
                  </h3>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-amber-500/90 mb-4 block">
                    {step.tagline}
                  </span>
                  <p className="font-sans text-xs text-[var(--muted)] leading-relaxed font-light">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Concierge Action Card */}
        <section className="py-20">
          <div className="page-container">
            <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-8 sm:p-14 text-center max-w-3xl mx-auto">
              <span className="font-mono text-xs uppercase tracking-[0.25em] text-amber-500 font-semibold mb-4 block">
                Privilege & Eksklusivitas
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-[var(--ink)] font-normal mb-4">
                Siap Menemukan Jejak Aroma Anda?
              </h2>
              <p className="font-sans text-sm sm:text-base text-[var(--muted)] font-light leading-relaxed mb-8 max-w-xl mx-auto">
                Konsultasi awal dilakukan secara daring atau tatap muka di atelier kami. Formula Anda akan dirahasiakan dan tidak akan pernah diproduksi ulang untuk pihak lain.
              </p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white px-9 py-4 font-semibold text-sm sm:text-base shadow-xl transition cursor-pointer"
              >
                <span>Hubungi Concierge via WhatsApp</span>
                <span>→</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--surface)] py-10 text-center text-xs text-[var(--muted)] font-sans">
        <div className="page-container">
          <p>&copy; 2026 FRG Parfume. All rights reserved. Authentic Haute Perfumery.</p>
        </div>
      </footer>
    </div>
  );
}
