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

const CTA_CLASS =
  'inline-flex items-center gap-3 rounded-full bg-[var(--ink)] px-8 py-3.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--bg)] transition-colors hover:bg-[var(--ink)]/85 cursor-pointer';

export default function BespokePage() {
  const whatsappUrl = generateBespokeInquiryUrl(DEFAULT_STORE_CONFIG);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors">
      <Header />
      <ApothecaryTicker />

      <main className="w-full pb-24">
        {/* Atmospheric hero */}
        <section className="relative overflow-hidden border-b border-[var(--line)]">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 65% 80% at 78% 28%, var(--accent-soft) 0%, transparent 72%)',
            }}
            aria-hidden="true"
          />
          <div className="page-container relative py-20 sm:py-28">
            <div className="max-w-3xl">
              <div className="mb-8 flex items-center gap-4">
                <span className="h-px w-10 bg-[var(--accent)]" />
                <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--accent)]">
                  Layanan Personalisasi Aroma Privat
                </span>
              </div>

              <h1 className="font-serif text-6xl font-normal leading-[0.95] tracking-tight sm:text-7xl lg:text-[5.5rem]">
                Bespoke
                <br />
                Perfumery.
              </h1>

              <div className="mt-8 max-w-xl space-y-4">
                <p className="font-sans text-sm sm:text-base font-light leading-relaxed text-[var(--muted)]">
                  Sebuah karya seni cair yang diciptakan hanya untuk satu orang di dunia.
                </p>
                <p className="font-sans text-sm sm:text-base font-light leading-relaxed text-[var(--muted)]">
                  Kami merancang formula personal yang menyatu dengan kimia tubuh Anda — tanda tangan aroma yang tak tergantikan.
                </p>
              </div>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-10 ${CTA_CLASS}`}
              >
                Jadwalkan Konsultasi
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </section>

        {/* Editorial formulation timeline */}
        <section className="border-b border-[var(--line)] py-20 sm:py-28">
          <div className="page-container">
            <div className="mb-14 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--muted)]">
                  Metodologi Kreasi
                </span>
                <h2 className="mt-3 font-serif text-3xl font-normal sm:text-4xl">
                  Empat Tahap Menuju Aroma Pribadi
                </h2>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--muted)]">
                01 — 04
              </span>
            </div>

            <div className="border-t border-[var(--line)]">
              {BESPOKE_STEPS.map((step) => (
                <div
                  key={step.number}
                  className="grid grid-cols-1 gap-4 border-b border-[var(--line)] py-8 sm:grid-cols-12 sm:gap-8"
                >
                  <span className="font-mono text-xs text-[var(--accent)] sm:col-span-1">
                    {step.number}
                  </span>
                  <div className="sm:col-span-5">
                    <h3 className="font-serif text-2xl font-normal sm:text-3xl">
                      {step.title}
                    </h3>
                    <p className="mt-2 font-serif text-sm italic text-[var(--muted)]">
                      {step.tagline}
                    </p>
                  </div>
                  <p className="font-sans text-xs leading-relaxed text-[var(--muted)] sm:col-span-6 sm:text-sm">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Concierge */}
        <section className="py-20 sm:py-28">
          <div className="page-container">
            <div className="flex flex-col items-start gap-8 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-xl">
                <span className="block font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--muted)]">
                  Privilege & Eksklusivitas
                </span>
                <h2 className="mt-3 font-serif text-3xl font-normal sm:text-4xl">
                  Siap Menemukan Jejak Aroma Anda?
                </h2>
                <p className="mt-4 font-sans text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
                  Konsultasi awal daring atau tatap muka di atelier kami. Formula Anda akan dirahasiakan dan tidak akan pernah diproduksi ulang untuk pihak lain.
                </p>
              </div>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={CTA_CLASS}
              >
                Hubungi Concierge
                <span aria-hidden="true">↗</span>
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
