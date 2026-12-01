'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AppLanguage, HighlightLocaleCopy, HighlightSlotConfig, HighlightSlotId, JournalArticle, Product } from '../../../types/index.ts';
import { buildSeedHighlightSlots, SEED_SLOT_LINKS } from '../../../lib/highlight-defaults.ts';
import { applyProductCopyToSlot, cloneHighlightLocaleCopy, cloneHighlightSlot, deriveProductDefaultCopy } from '../../../lib/highlight-validation.ts';
import { saveHighlightSlotAction, translateHighlightCopyAction } from '../../../actions/highlights.ts';
import { useLanguage } from '../../../lib/i18n/language-context.ts';
import { HighlightSlotSelector } from './HighlightSlotSelector.tsx';
import { HighlightActionToolbar, type HighlightStatusBannerState } from './HighlightActionToolbar.tsx';
import { HighlightPickerCard } from './HighlightPickerCard.tsx';
import { HighlightLocaleColumn } from './HighlightLocaleColumn.tsx';
import { HighlightPreviewPane } from './HighlightPreviewPane.tsx';

interface HighlightEditorClientProps {
  initialSlots: HighlightSlotConfig[];
  initialSlotId?: HighlightSlotId;
  products: Product[];
  articles: JournalArticle[];
  migrationMissing?: boolean;
}

type DraftFlagMap = Record<HighlightSlotId, { en: boolean; id: boolean }>;
type UndoMap = Partial<Record<HighlightSlotId, { targetLang: AppLanguage; prev: HighlightLocaleCopy }>>;

const EMPTY_FLAGS = (): DraftFlagMap => ({
  1: { en: false, id: false }, 2: { en: false, id: false }, 3: { en: false, id: false }, 4: { en: false, id: false },
});
const serializeSlot = ({ productId, journalId, isEnabled, locales }: HighlightSlotConfig) =>
  JSON.stringify({ productId, journalId, isEnabled, locales });

export function HighlightEditorClient({ initialSlots, initialSlotId = 1, products, articles, migrationMissing = false }: HighlightEditorClientProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const h = t.admin.ops.highlights;

  const [savedSlots, setSavedSlots] = useState<HighlightSlotConfig[]>(() => initialSlots.map(cloneHighlightSlot));
  const [drafts, setDrafts] = useState<HighlightSlotConfig[]>(() => initialSlots.map(cloneHighlightSlot));
  const [activeSlotId, setActiveSlotId] = useState<HighlightSlotId>(initialSlotId);
  const [previewLang, setPreviewLang] = useState<AppLanguage>('en');
  const [draftTranslated, setDraftTranslated] = useState<DraftFlagMap>(EMPTY_FLAGS);
  const [undoSnapshots, setUndoSnapshots] = useState<UndoMap>({});
  const [isTranslating, setIsTranslating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState<HighlightStatusBannerState | null>(null);

  const currentSlot = drafts.find((s) => s.id === activeSlotId) ?? drafts[0];
  const selectedProduct = currentSlot.productId ? products.find((p) => p.id === currentSlot.productId) : undefined;
  const isDirty = (slotId: HighlightSlotId) => {
    const d = drafts.find((s) => s.id === slotId);
    const s = savedSlots.find((x) => x.id === slotId);
    return Boolean(d && s && serializeSlot(d) !== serializeSlot(s));
  };

  const patchDraftSlot = (slotId: HighlightSlotId, updater: (prev: HighlightSlotConfig) => HighlightSlotConfig) => {
    setDrafts((prev) => prev.map((item) => (item.id === slotId ? updater(cloneHighlightSlot(item)) : item)));
  };

  const clearSlotMetadata = (slotId: HighlightSlotId) => {
    setDraftTranslated((prev) => ({ ...prev, [slotId]: { en: false, id: false } }));
    setUndoSnapshots((prev) => { const next = { ...prev }; delete next[slotId]; return next; });
  };

  const handleFieldChange = (lang: AppLanguage, field: keyof HighlightLocaleCopy, value: string) => {
    patchDraftSlot(activeSlotId, (slot) => ({ ...slot, locales: { ...slot.locales, [lang]: { ...slot.locales[lang], [field]: value } } }));
    setDraftTranslated((prev) => ({ ...prev, [activeSlotId]: { ...prev[activeSlotId], [lang]: false } }));
  };

  const handlePickerChange = (patch: Partial<{ isEnabled: boolean; productId: string | null; journalId: string | null }>) => {
    if ('productId' in patch && patch.productId !== currentSlot.productId) {
      const nextProd = patch.productId ? products.find((p) => p.id === patch.productId) : undefined;
      const nextEnabled = nextProd ? (!currentSlot.productId ? true : currentSlot.isEnabled) : false;
      patchDraftSlot(activeSlotId, (slot) => ({ ...applyProductCopyToSlot(slot, nextProd), ...patch, isEnabled: nextEnabled }));
      clearSlotMetadata(activeSlotId);
      setStatus(null);
      return;
    }
    patchDraftSlot(activeSlotId, (slot) => ({ ...slot, ...patch }));
  };

  const handleResetToProductDefault = (lang: AppLanguage) => {
    if (!selectedProduct) return;
    const defaults = deriveProductDefaultCopy(selectedProduct);
    patchDraftSlot(activeSlotId, (slot) => ({ ...slot, locales: { ...slot.locales, [lang]: { ...slot.locales[lang], ...defaults } } }));
    setDraftTranslated((prev) => ({ ...prev, [activeSlotId]: { ...prev[activeSlotId], [lang]: false } }));
    setStatus({ kind: 'info', msg: h.notices.resetToProductOk(lang) });
  };

  const handleAutoTranslate = async (from: AppLanguage, to: AppLanguage) => {
    if (isTranslating || isSaving) return;
    setIsTranslating(true);
    setStatus(null);
    const res = await translateHighlightCopyAction({ slotId: activeSlotId, from, to, copy: currentSlot.locales[from] });
    setIsTranslating(false);
    if (!res.success || !res.translated) {
      setStatus({ kind: 'danger', msg: res.error || 'Translation unavailable. Edit manually.' });
      return;
    }
    const previousCopy = cloneHighlightLocaleCopy(currentSlot.locales[to]);
    const nextCopy = res.translated;
    setUndoSnapshots((prev) => ({ ...prev, [activeSlotId]: { targetLang: to, prev: previousCopy } }));
    patchDraftSlot(activeSlotId, (slot) => ({ ...slot, locales: { ...slot.locales, [to]: cloneHighlightLocaleCopy(nextCopy) } }));
    setDraftTranslated((prev) => ({ ...prev, [activeSlotId]: { ...prev[activeSlotId], [to]: true } }));
    setStatus({ kind: 'ok', msg: h.notices.translatedOk(from, to) });
  };

  const handleUndoAutoTranslate = () => {
    const snap = undoSnapshots[activeSlotId];
    if (!snap) return;
    patchDraftSlot(activeSlotId, (slot) => ({ ...slot, locales: { ...slot.locales, [snap.targetLang]: cloneHighlightLocaleCopy(snap.prev) } }));
    clearSlotMetadata(activeSlotId);
    setStatus({ kind: 'info', msg: h.notices.undoneOk });
  };

  const handleRestoreSeed = () => {
    const seedSlot = buildSeedHighlightSlots().find((s) => s.id === activeSlotId)!;
    const link = SEED_SLOT_LINKS[activeSlotId];
    const matchedProd = products.find((p) => p.id === seedSlot.productId || p.slug === link.productSlug);
    const matchedArt = articles.find((a) => a.id === seedSlot.journalId || a.slug === link.journalSlug);
    patchDraftSlot(activeSlotId, (prev) => ({ ...cloneHighlightSlot(seedSlot), productId: matchedProd?.id ?? prev.productId, journalId: matchedArt?.id ?? prev.journalId }));
    clearSlotMetadata(activeSlotId);
    setStatus({ kind: 'info', msg: h.notices.restoredSeed(activeSlotId) });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving || isTranslating) return;
    setIsSaving(true);
    setStatus(null);
    const { id, productId, journalId, isEnabled, locales } = currentSlot;
    const res = await saveHighlightSlotAction({ id, productId, journalId, isEnabled, locales });
    setIsSaving(false);

    if (!res.success || !res.data) {
      setStatus({ kind: 'danger', msg: res.error || 'Failed to save changes.' });
      return;
    }

    const updated = res.data;
    setSavedSlots((prev) => prev.map((s) => (s.id === updated.id ? cloneHighlightSlot(updated) : s)));
    setDrafts((prev) => prev.map((s) => (s.id === updated.id ? cloneHighlightSlot(updated) : s)));
    clearSlotMetadata(updated.id);
    setStatus({ kind: 'ok', msg: h.notices.savedOk(updated.id) });
    router.refresh();
  };

  const slotDirty = isDirty(activeSlotId);
  return (
    <div className="space-y-5">
      {migrationMissing && (
        <div className="rounded-xl border px-4 py-3 text-xs leading-relaxed" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', borderColor: 'var(--danger-border)' }}>
          {h.migrationMissingWarning}
        </div>
      )}

      <HighlightSlotSelector drafts={drafts} activeSlotId={activeSlotId} products={products} labels={h} isDirty={isDirty} onSelect={(slotId) => { setActiveSlotId(slotId); setStatus(null); }} />

      <form onSubmit={handleSave} className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-5 space-y-4">
        <HighlightActionToolbar
          activeSlotId={activeSlotId}
          hasUndoSnapshot={Boolean(undoSnapshots[activeSlotId])}
          isTranslating={isTranslating}
          isSaving={isSaving}
          status={status}
          labels={h}
          onTranslate={handleAutoTranslate}
          onUndo={handleUndoAutoTranslate}
          onRestoreSeed={handleRestoreSeed}
          onDismissStatus={() => setStatus(null)}
        />

        <HighlightPickerCard isEnabled={currentSlot.isEnabled} productId={currentSlot.productId} journalId={currentSlot.journalId} products={products} articles={articles} labels={h} onChange={handlePickerChange} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(['id', 'en'] as const).map((lang) => (
            <HighlightLocaleColumn
              key={lang}
              slotId={activeSlotId}
              lang={lang}
              copy={currentSlot.locales[lang]}
              selectedProduct={selectedProduct}
              isDraftTranslated={draftTranslated[activeSlotId][lang]}
              isDirty={slotDirty}
              labels={h}
              onChangeField={handleFieldChange}
              onResetToDefault={handleResetToProductDefault}
            />
          ))}
        </div>

        {status && (
          <div role="status" className="rounded-xl border px-3.5 py-2.5 text-xs" style={{ backgroundColor: `var(--${status.kind}-bg)`, color: `var(--${status.kind}-text)`, borderColor: `var(--${status.kind}-border)` }}>
            {status.msg}
          </div>
        )}

        <div className="pt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[var(--muted)]">{h.notices.saveFooterHint}</span>
          <button type="submit" disabled={isSaving || isTranslating} className="rounded-xl bg-[var(--gold)] px-5 py-2.5 text-xs font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer">
            {isSaving ? h.savingBtn : h.saveBtn}
          </button>
        </div>
      </form>

      <HighlightPreviewPane slot={currentSlot} products={products} articles={articles} previewLang={previewLang} onChangePreviewLang={setPreviewLang} labels={h} />
    </div>
  );
}
