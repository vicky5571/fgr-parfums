import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { JournalArticle } from '../../types/index.ts';

interface EditorialTeasersProps {
  latestArticle?: JournalArticle;
}

const LINK_CLASS =
  'inline-flex w-fit items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent)] transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer';

const EYEBROW_CLASS =
  'block font-mono text-[10px] uppercase tracking-[0.24em] text-[var(--accent)]';

export function EditorialTeasers({ latestArticle }: EditorialTeasersProps) {
  return (
    <section className="py-20">
      <div className="page-container">
        <div className="grid grid-cols-1 divide-y divide-[var(--line)] border-y border-[var(--line)] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          {/* Journal */}
          <div className="flex flex-col justify-between gap-10 py-10 lg:py-14 lg:pr-12">
            <div>
              <span className={EYEBROW_CLASS}>Jurnal Olfaktori</span>
              <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start">
                {latestArticle && (
                  <div className="relative aspect-4/3 w-full shrink-0 overflow-hidden sm:w-40">
                    <Image
                      src={latestArticle.coverImage}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 100vw, 160px"
                      className="object-cover"
                    />
                  </div>
                )}
                <div>
                  <h3 className="font-serif text-2xl leading-snug sm:text-3xl">
                    {latestArticle
                      ? latestArticle.title
                      : 'Narasi Bahan Mentah Nusantara'}
                  </h3>
                  <p className="mt-3 font-sans text-xs sm:text-sm font-light leading-relaxed text-[var(--muted)] line-clamp-3">
                    {latestArticle
                      ? latestArticle.excerpt
                      : 'Eksplorasi mendalam mengenai asal-usul kayu cendana, maserasi minyak nilam, dan panduan piramida wewangian.'}
                  </p>
                </div>
              </div>
            </div>
            <Link href="/journal" className={LINK_CLASS}>
              Buka arsip jurnal <span aria-hidden="true">↗</span>
            </Link>
          </div>

          {/* Bespoke */}
          <div
            className="flex flex-col justify-between gap-10 py-10 lg:py-14 lg:pl-12"
            style={{
              background:
                'radial-gradient(ellipse 85% 75% at 88% 18%, color-mix(in oklab, var(--brand-ember) 7%, transparent), transparent 72%)',
            }}
          >
            <div>
              <span className={EYEBROW_CLASS}>Layanan Privat</span>
              <h3 className="mt-6 font-serif text-2xl leading-snug sm:text-3xl">
                Bespoke Perfumery
              </h3>
              <p className="mt-3 max-w-md font-sans text-xs sm:text-sm font-light leading-relaxed text-[var(--muted)]">
                Konsultasi eksklusif bersama master perfumer kami untuk merancang formula aroma pribadi yang diciptakan khusus hanya untuk Anda.
              </p>
            </div>
            <Link href="/bespoke" className={LINK_CLASS}>
              Pelajari layanan bespoke <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
