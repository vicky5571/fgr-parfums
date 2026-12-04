'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import type { Gender, HighlightSlotConfig, HighlightSlotId, Product } from '../../types/index.ts';
import { QuickStockToggle } from './QuickStockToggle.tsx';
import { toggleProductActiveAction, deleteProductAction } from '../../actions/catalog.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { getPrimaryProductImage } from '../../lib/image-order.ts';

interface CatalogTableProps {
  products: Product[];
  highlightSlots?: HighlightSlotConfig[];
}

export function CatalogTable({ products, highlightSlots = [] }: CatalogTableProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const c = t.admin.catalog;
  const genders = t.common.gender;
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const slotMap = new Map<string, HighlightSlotId[]>();
  for (const slot of highlightSlots) {
    if (!slot.isEnabled || !slot.productId) continue;
    const existing = slotMap.get(slot.productId) ?? [];
    existing.push(slot.id);
    slotMap.set(slot.productId, existing);
  }

  const filteredProducts = products.filter((p) => {
    const term = searchTerm.toLowerCase();
    const productGender = (p.gender || p.category || 'UNISEX').toUpperCase() as Gender;
    const genderLabel = genders[productGender] || productGender;
    return (
      p.name.toLowerCase().includes(term) ||
      productGender.toLowerCase().includes(term) ||
      genderLabel.toLowerCase().includes(term)
    );
  });

  function handleToggleActive(productId: string, currentActive: boolean) {
    setActionError(null);
    startTransition(async () => {
      const res = await toggleProductActiveAction(productId, !currentActive);
      if (!res.success) {
        setActionError(res.error || c.stockUpdateFailed);
        return;
      }
      router.refresh();
    });
  }

  function handleConfirmDelete(productId: string) {
    setActionError(null);
    startTransition(async () => {
      try {
        const res = await deleteProductAction(productId);
        if (!res.success) {
          setActionError(res.error || c.deleteFailed);
          return;
        }
        setConfirmDeleteId(null);
        router.refresh();
      } catch (err: unknown) {
        setActionError(err instanceof Error ? err.message : c.deleteFailed);
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <input
          type="text"
          placeholder={c.searchPlaceholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full sm:w-72 rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2 text-xs sm:text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
        />
        <span className="text-xs text-[var(--muted)]">
          Total: <strong className="text-[var(--ink)]">{c.totalCount(filteredProducts.length)}</strong>
        </span>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-2.5 text-xs text-[var(--danger-text)]"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="shrink-0 font-mono uppercase tracking-wider underline cursor-pointer"
          >
            {c.cancelBtn}
          </button>
        </div>
      )}

      <div tabIndex={0} role="region" aria-label={t.admin.pages.dashboard.title} className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 [box-shadow:var(--panel-shadow)] backdrop-blur-sm">
        <table className="w-full text-left text-xs sm:text-sm text-[var(--ink)]/85">
          <thead className="border-b border-[var(--line)] bg-[var(--surface-hover)]/75 text-[11px] uppercase tracking-wider text-[var(--muted)]">
            <tr>
              <th className="px-5 py-4">{c.headers.fragrance}</th>
              <th className="px-5 py-4">{c.headers.gender}</th>
              <th className="px-5 py-4">{c.headers.variantStatus}</th>
              <th className="px-5 py-4 text-center">{c.headers.storefrontVisible}</th>
              <th className="px-5 py-4 text-right">{c.headers.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {filteredProducts.map((p) => {
              const primaryImg = getPrimaryProductImage(p.images);
              return (
                <tr key={p.id} className="transition hover:bg-[var(--surface-hover)]/45">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--bg)] p-1 flex items-center justify-center">
                        {primaryImg ? (
                          <Image
                            src={primaryImg.imageUrl}
                            alt={p.name}
                            width={40}
                            height={48}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="text-[10px] text-[var(--muted)]">FGR</span>
                        )}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-serif font-bold text-[var(--ink)]">{p.name}</span>
                          {(slotMap.get(p.id) ?? []).map((slotId) => (
                            <Link
                              key={slotId}
                              href={`/admin/highlights?slot=${slotId}`}
                              className="rounded-full border border-[var(--gold-border)] bg-[var(--gold-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--gold-strong)] hover:opacity-85 transition"
                            >
                              {c.highlightSlotBadge(slotId)}
                            </Link>
                          ))}
                        </div>
                        {p.tagline && (
                          <div className="line-clamp-1 text-[11px] text-[var(--muted)] font-light">
                            {p.tagline}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <span className="rounded-full bg-[var(--bg)] border border-[var(--line)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink)]/85">
                      {genders[(p.gender || p.category || 'UNISEX').toUpperCase() as Gender] || p.gender || genders.UNISEX}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      {p.variants?.map((v) => (
                        <QuickStockToggle
                          key={v.id}
                          variantId={v.id}
                          variantName={v.name}
                          initialStatus={v.status}
                        />
                      ))}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-center">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggleActive(p.id, p.isActive)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold border transition cursor-pointer ${
                        p.isActive
                          ? 'border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)]'
                          : 'border-[var(--control-line)] bg-[var(--bg)] text-[var(--muted)]'
                      }`}
                    >
                      {p.isActive ? c.activeBadge : c.archivedBadge}
                    </button>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {confirmDeleteId === p.id ? (
                        <>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleConfirmDelete(p.id)}
                            className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--danger-text)] transition hover:opacity-90 cursor-pointer disabled:opacity-50"
                          >
                            {c.confirmDeleteBtn}
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--muted)] transition hover:text-[var(--ink)] cursor-pointer disabled:opacity-50"
                          >
                            {c.cancelBtn}
                          </button>
                        </>
                      ) : (
                        <>
                          <Link
                            href={`/admin/products/${p.id}/edit`}
                            className="rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]/85 transition hover:border-[var(--gold)] hover:text-[var(--gold)]"
                          >
                            {c.editBtn}
                          </Link>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                              setActionError(null);
                              setConfirmDeleteId(p.id);
                            }}
                            className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--muted)] transition hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer disabled:opacity-50"
                          >
                            {c.deleteBtn}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
