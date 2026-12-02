'use client';

import React, { useState } from 'react';
import type { StoreCheckoutSettingsUpdateInput } from '../../../types/index.ts';
import type { AdminSettingsMessages } from '../../../lib/i18n/admin-settings.ts';
import {
  generateBespokeInquiryUrl,
  generateBespokeOrderText,
  generateBespokeOrderUrl,
  generateMultiItemWhatsAppOrderText,
  generateMultiItemWhatsAppOrderUrl,
  generateWhatsAppOrderText,
  generateWhatsAppOrderUrl,
} from '../../../lib/whatsapp.ts';
import {
  isValidNormalizedWhatsAppPhone,
  normalizeWhatsAppPhone,
} from '../../../lib/store-settings-validation.ts';

interface WhatsAppPreviewPanelProps {
  draft: StoreCheckoutSettingsUpdateInput;
  labels: AdminSettingsMessages['preview'];
}

type PreviewChannel = 'single' | 'cart' | 'bespokeOrder' | 'bespokeConsult';

const SAMPLE_SINGLE = {
  productName: 'Sello Cendana',
  variantName: '50ml',
  qty: 1,
  unitPrice: 289000,
  totalPrice: 289000,
  customerName: 'Aditya Pratama',
  shippingAddress: 'Jl. Senopati No. 12, Jakarta Selatan',
  notes: 'Mohon bungkus rapi',
  isPreOrder: true,
};

const SAMPLE_CART = {
  items: [
    {
      productId: 'prod-sello-cendana',
      productSlug: 'sello-cendana',
      productName: 'Sello Cendana',
      variantId: 'var-1',
      variantName: '50ml',
      sizeMl: 50,
      unitPrice: 289000,
      quantity: 1,
      isPreOrder: true,
    },
  ],
  customerName: 'Aditya Pratama',
  shippingAddress: 'Jl. Senopati No. 12, Jakarta Selatan',
};

const SAMPLE_FORMULA = {
  vesselSize: 50 as const,
  concentration: 'EXTRAIT_DE_PARFUM' as const,
  accordProfile: 'BALANCED_HARMONY' as const,
  topNotes: ['Bergamot'],
  heartNotes: ['Sandalwood'],
  baseNotes: ['Amber'],
  ratios: { top: 25, heart: 45, base: 30 },
  boxPackaging: 'RIGID_COFFRET' as const,
};

const SAMPLE_PRICING = {
  basePrice: 349000,
  concentrationSurcharge: 100000,
  preciousNotesSurcharges: [],
  packagingSurcharge: 0,
  totalPrice: 449000,
};

export function WhatsAppPreviewPanel({ draft, labels }: WhatsAppPreviewPanelProps) {
  const [channel, setChannel] = useState<PreviewChannel>('single');
  const normalizedPhone = normalizeWhatsAppPhone(draft.phoneNumber);
  const canTest = isValidNormalizedWhatsAppPhone(normalizedPhone);

  let previewText = '';
  let previewUrl = '';
  if (channel === 'single') {
    previewText = generateWhatsAppOrderText(SAMPLE_SINGLE, draft);
    previewUrl = generateWhatsAppOrderUrl(SAMPLE_SINGLE, draft);
  } else if (channel === 'cart') {
    previewText = generateMultiItemWhatsAppOrderText(draft, SAMPLE_CART);
    previewUrl = generateMultiItemWhatsAppOrderUrl(draft, SAMPLE_CART);
  } else if (channel === 'bespokeOrder') {
    previewText = generateBespokeOrderText(SAMPLE_FORMULA, SAMPLE_PRICING, draft, undefined, 'Atelier 50ml');
    previewUrl = generateBespokeOrderUrl(SAMPLE_FORMULA, SAMPLE_PRICING, draft, undefined, 'Atelier 50ml');
  } else {
    previewUrl = generateBespokeInquiryUrl(draft, { occasion: 'Daily Signature' });
    previewText = decodeURIComponent(previewUrl.split('?text=')[1] || '');
  }

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
            {labels.eyebrow}
          </span>
          <p className="text-xs font-medium text-[var(--ink)] mt-0.5">{labels.subtitle}</p>
        </div>
        {canTest && (
          <a
            href={previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-emerald-500/40 bg-emerald-600/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600/20 transition"
          >
            {labels.testLinkCta}
          </a>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['single', 'cart', 'bespokeOrder', 'bespokeConsult'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setChannel(tab)}
            className={`rounded-full px-3 py-1 font-mono text-[11px] border transition cursor-pointer ${
              channel === tab
                ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)] font-semibold'
                : 'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            {labels.tabs[tab]}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-[var(--line)] pb-2 font-mono text-[10px] text-[var(--muted)]">
          <span>{labels.targetPhoneLabel}</span>
          <span className="text-[var(--ink)] font-semibold">
            {canTest ? `https://wa.me/${normalizedPhone}` : 'Invalid number'}
          </span>
        </div>
        <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-[var(--ink)]">
          {previewText}
        </pre>
      </div>
    </div>
  );
}
