'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AppLanguage, JournalArticle, OlfactoryGuideConfig, OlfactoryGuideLocaleCopy, OlfactoryGuideSlotIds, OlfactoryGuideSlotNumber } from '../../../types/index.ts';
import { buildDefaultOlfactoryGuideConfig } from '../../../lib/guide-defaults.ts';
import { cloneGuideConfig, cloneGuideLocaleCopy } from '../../../lib/guide-validation.ts';
import { remapFallbackGuideSlotsToEntities, resolveGuideShowcaseArticles } from '../../../lib/guide-resolver.ts';
import { saveOlfactoryGuideAction, translateGuideCopyAction } from '../../../actions/guide.ts';
import { LanguageContext, useLanguage } from '../../../lib/i18n/language-context.ts';
import { getDictionary } from '../../../lib/i18n/index.ts';
import { OlfactoryGuideSection } from '../../home/OlfactoryGuideSection.tsx';
import { GuideIntroFieldsPanel } from './GuideIntroFieldsPanel.tsx';
import { GuideSlotsPanel } from './GuideSlotsPanel.tsx';

interface OlfactoryGuideEditorClientProps {
  initialConfig: OlfactoryGuideConfig;
  articles: JournalArticle[];
  migrationMissing?: boolean;
}

const SLOT_KEY: Record<OlfactoryGuideSlotNumber, keyof OlfactoryGuideSlotIds> = { 1: 'slot1ArticleId', 2: 'slot2ArticleId', 3: 'slot3ArticleId' };

const serializeConfig = (c: OlfactoryGuideConfig) =>
  JSON.stringify({ locales: c.locales, ctaHref: c.ctaHref, slot1ArticleId: c.slot1ArticleId, slot2ArticleId: c.slot2ArticleId, slot3ArticleId: c.slot3ArticleId });

export function OlfactoryGuideEditorClient({
  initialConfig,
  articles,
  migrationMissing = false,
}: OlfactoryGuideEditorClientProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const g = t.admin.ops.guide;

  const [savedConfig, setSavedConfig] = useState<OlfactoryGuideConfig>(() => cloneGuideConfig(initialConfig));
  const [draftConfig, setDraftConfig] = useState<OlfactoryGuideConfig>(() => cloneGuideConfig(initialConfig));
  const [previewLang, setPreviewLang] = useState<AppLanguage>('en');
  const [draftTranslated, setDraftTranslated] = useState<Record<AppLanguage, boolean>>({ en: false, id: false });
  const [undoSnapshot, setUndoSnapshot] = useState<{ targetLang: AppLanguage; prev: OlfactoryGuideLocaleCopy } | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'info' | 'danger'; msg: string } | null>(null);

  const isDirty = serializeConfig(draftConfig) !== serializeConfig(savedConfig);
  const previewArticles = resolveGuideShowcaseArticles({ config: draftConfig, articles, fromFallback: false });

  const handleFieldChange = (lang: AppLanguage, field: keyof OlfactoryGuideLocaleCopy, value: string) => {
    setDraftConfig((prev) => ({
      ...cloneGuideConfig(prev),
      locales: { ...prev.locales, [lang]: { ...prev.locales[lang], [field]: value } },
    }));
    setDraftTranslated((prev) => ({ ...prev, [lang]: false }));
  };

  const handleAssignSlot = (slotNum: OlfactoryGuideSlotNumber, nextId: string | null) => {
    setDraftConfig((prev) => {
      const next = cloneGuideConfig(prev);
      const targetKey = SLOT_KEY[slotNum];
      const previousId = next[targetKey];
      if (nextId) {
        const sibling = ([1, 2, 3] as const).find((n) => n !== slotNum && next[SLOT_KEY[n]] === nextId);
        if (sibling) next[SLOT_KEY[sibling]] = previousId;
      }
      next[targetKey] = nextId;
      return next;
    });
    setStatus(null);
  };

  const handleSwapSlots = (slotA: OlfactoryGuideSlotNumber, slotB: OlfactoryGuideSlotNumber) => {
    setDraftConfig((prev) => {
      const next = cloneGuideConfig(prev);
      const keyA = SLOT_KEY[slotA];
      const keyB = SLOT_KEY[slotB];
      const temp = next[keyA];
      next[keyA] = next[keyB];
      next[keyB] = temp;
      return next;
    });
  };

  const handleTranslate = async (from: AppLanguage, to: AppLanguage) => {
    if (isTranslating || isSaving) return;
    setIsTranslating(true);
    setStatus(null);
    const res = await translateGuideCopyAction({ from, to, copy: draftConfig.locales[from] });
    setIsTranslating(false);

    if (!res.success || !res.translated) {
      setStatus({ kind: 'danger', msg: res.error || 'Translation unavailable. Edit manually.' });
      return;
    }

    const translatedCopy = res.translated;
    setUndoSnapshot({ targetLang: to, prev: cloneGuideLocaleCopy(draftConfig.locales[to]) });
    setDraftConfig((prev) => ({
      ...cloneGuideConfig(prev),
      locales: { ...prev.locales, [to]: cloneGuideLocaleCopy(translatedCopy) },
    }));
    setDraftTranslated((prev) => ({ ...prev, [to]: true }));
    setStatus({ kind: 'ok', msg: g.notices.translatedOk(from, to) });
  };

  const handleUndo = () => {
    if (!undoSnapshot) return;
    setDraftConfig((prev) => ({
      ...cloneGuideConfig(prev),
      locales: { ...prev.locales, [undoSnapshot.targetLang]: cloneGuideLocaleCopy(undoSnapshot.prev) },
    }));
    setDraftTranslated({ en: false, id: false });
    setUndoSnapshot(null);
    setStatus({ kind: 'info', msg: g.notices.undoneOk });
  };

  const handleRestoreSeed = () => {
    const defaults = remapFallbackGuideSlotsToEntities(buildDefaultOlfactoryGuideConfig(), articles);
    setDraftConfig(defaults);
    setDraftTranslated({ en: false, id: false });
    setUndoSnapshot(null);
    setStatus({ kind: 'info', msg: g.notices.restoredSeed });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving || isTranslating) return;
    setIsSaving(true);
    setStatus(null);
    const { locales, ctaHref, slot1ArticleId, slot2ArticleId, slot3ArticleId } = draftConfig;
    const res = await saveOlfactoryGuideAction({ locales, ctaHref, slot1ArticleId, slot2ArticleId, slot3ArticleId });
    setIsSaving(false);

    if (!res.success || !res.data) {
      setStatus({ kind: 'danger', msg: res.error || 'Failed to save changes.' });
      return;
    }

    const updated = cloneGuideConfig(res.data);
    setSavedConfig(updated);
    setDraftConfig(cloneGuideConfig(updated));
    setDraftTranslated({ en: false, id: false });
    setUndoSnapshot(null);
    setStatus({ kind: 'ok', msg: g.notices.savedOk });
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {migrationMissing && (
        <div className="rounded-xl border px-4 py-3 text-xs leading-relaxed" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', borderColor: 'var(--danger-border)' }}>
          {g.migrationMissingWarning}
        </div>
      )}

      {previewArticles.length === 0 && (
        <div className="rounded-xl border px-4 py-3 text-xs leading-relaxed" style={{ backgroundColor: 'var(--info-bg)', color: 'var(--info-text)', borderColor: 'var(--info-border)' }}>
          {g.hiddenSectionNotice}
        </div>
      )}

      <form onSubmit={handleSave} className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-5 space-y-5">
        {status && (
          <div className="flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs" style={{ backgroundColor: `var(--${status.kind}-bg)`, color: `var(--${status.kind}-text)`, borderColor: `var(--${status.kind}-border)` }}>
            <span>{status.msg}</span>
            <button type="button" onClick={() => setStatus(null)} className="font-mono text-[10px] uppercase hover:underline cursor-pointer">
              {g.dismissBtn}
            </button>
          </div>
        )}

        <GuideIntroFieldsPanel
          locales={draftConfig.locales}
          ctaHref={draftConfig.ctaHref}
          draftTranslated={draftTranslated}
          isDirty={isDirty}
          hasUndoSnapshot={Boolean(undoSnapshot)}
          isTranslating={isTranslating}
          isSaving={isSaving}
          labels={g}
          onChangeField={handleFieldChange}
          onChangeHref={(ctaHref) => setDraftConfig((prev) => ({ ...cloneGuideConfig(prev), ctaHref }))}
          onTranslate={handleTranslate}
          onUndo={handleUndo}
          onRestoreSeed={handleRestoreSeed}
        />

        <GuideSlotsPanel
          slots={{ slot1ArticleId: draftConfig.slot1ArticleId, slot2ArticleId: draftConfig.slot2ArticleId, slot3ArticleId: draftConfig.slot3ArticleId }}
          articles={articles}
          labels={g}
          onAssignSlot={handleAssignSlot}
          onSwapSlots={handleSwapSlots}
        />

        <div className="pt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[var(--muted)]">{g.notices.saveFooterHint}</span>
          <button type="submit" disabled={isSaving || isTranslating} className="rounded-xl bg-[var(--gold)] px-5 py-2.5 text-xs font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer">
            {isSaving ? g.savingBtn : g.saveBtn}
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">{g.preview.eyebrow}</span>
            <p className="text-xs font-medium text-[var(--ink)] mt-0.5">{g.preview.subtitle}</p>
          </div>
          <div className="inline-flex rounded-full border border-[var(--line)] bg-[var(--bg)] p-0.5 text-xs font-mono shrink-0">
            {(['en', 'id'] as const).map((langOption) => (
              <button key={langOption} type="button" onClick={() => setPreviewLang(langOption)} className={`px-3 py-1 rounded-full transition cursor-pointer ${previewLang === langOption ? 'bg-[var(--gold)] text-[var(--gold-ink)] font-semibold' : 'text-[var(--muted)] hover:text-[var(--ink)]'}`}>
                {langOption.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {previewArticles.length > 0 ? (
          <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--bg)] pb-6">
            <LanguageContext.Provider value={{ lang: previewLang, mounted: true, setLanguage: () => {}, toggleLanguage: () => {}, t: getDictionary(previewLang) }}>
              <OlfactoryGuideSection articles={previewArticles} config={draftConfig} hideQuickEdit />
            </LanguageContext.Provider>
          </div>
        ) : (
          <div className="flex min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--line)] bg-[var(--bg)] p-8 text-center">
            <p className="font-serif text-lg text-[var(--ink)]">{g.preview.emptyTitle}</p>
            <p className="mt-1.5 max-w-md text-xs text-[var(--muted)]">{g.preview.emptyBody}</p>
          </div>
        )}
      </div>
    </div>
  );
}
