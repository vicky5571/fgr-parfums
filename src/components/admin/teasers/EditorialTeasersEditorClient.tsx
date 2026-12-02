'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type {
  AppLanguage,
  EditorialTeaserBespokeLocaleCopy,
  EditorialTeaserJournalLocaleCopy,
  EditorialTeasersConfig,
  EditorialTeasersLocaleCopy,
  JournalArticle,
} from '../../../types/index.ts';
import { buildDefaultEditorialTeasersConfig } from '../../../lib/teasers-defaults.ts';
import { cloneTeasersConfig, cloneTeasersLocaleCopy } from '../../../lib/teasers-validation.ts';
import { resolveTeaserJournalArticle } from '../../../lib/teasers-resolver.ts';
import { saveEditorialTeasersAction, translateTeasersCopyAction } from '../../../actions/teasers.ts';
import { LanguageContext, useLanguage } from '../../../lib/i18n/language-context.ts';
import { getDictionary } from '../../../lib/i18n/index.ts';
import { EditorialTeasers } from '../../home/EditorialTeasers.tsx';
import { TeasersPinRoutesCard } from './TeasersPinRoutesCard.tsx';
import { TeasersColumnsForm } from './TeasersColumnsForm.tsx';

interface EditorialTeasersEditorClientProps {
  initialConfig: EditorialTeasersConfig;
  articles: JournalArticle[];
  migrationMissing?: boolean;
}

const serializeConfig = (c: EditorialTeasersConfig) =>
  JSON.stringify({
    featuredArticleId: c.featuredArticleId,
    journalCtaHref: c.journalCtaHref,
    bespokeCtaHref: c.bespokeCtaHref,
    locales: c.locales,
  });

export function EditorialTeasersEditorClient({
  initialConfig,
  articles,
  migrationMissing = false,
}: EditorialTeasersEditorClientProps) {
  const router = useRouter();
  const { lang: uiLang, t } = useLanguage();
  const labels = t.admin.ops.teasers;

  const [savedConfig, setSavedConfig] = useState<EditorialTeasersConfig>(() => cloneTeasersConfig(initialConfig));
  const [draftConfig, setDraftConfig] = useState<EditorialTeasersConfig>(() => cloneTeasersConfig(initialConfig));
  const [previewLang, setPreviewLang] = useState<AppLanguage>(uiLang);
  const [draftTranslated, setDraftTranslated] = useState<Record<AppLanguage, boolean>>({ en: false, id: false });
  const [undoSnapshot, setUndoSnapshot] = useState<{ targetLang: AppLanguage; prev: EditorialTeasersLocaleCopy } | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'danger' | 'info'; msg: string } | null>(null);

  const isDirty = serializeConfig(draftConfig) !== serializeConfig(savedConfig);
  const pinnedRecord = draftConfig.featuredArticleId
    ? articles.find((a) => a.id === draftConfig.featuredArticleId)
    : undefined;
  const isPinnedDraftOrMissing = Boolean(
    draftConfig.featuredArticleId && (!pinnedRecord || pinnedRecord.isPublished === false)
  );
  const previewArticle = resolveTeaserJournalArticle({ config: draftConfig, articles, fromFallback: false });

  const handleJournalField = (lang: AppLanguage, field: keyof EditorialTeaserJournalLocaleCopy, value: string) => {
    setDraftConfig((prev) => ({
      ...cloneTeasersConfig(prev),
      locales: {
        ...prev.locales,
        [lang]: { ...prev.locales[lang], journal: { ...prev.locales[lang].journal, [field]: value } },
      },
    }));
    setDraftTranslated((prev) => ({ ...prev, [lang]: false }));
  };

  const handleBespokeField = (lang: AppLanguage, field: keyof EditorialTeaserBespokeLocaleCopy, value: string) => {
    setDraftConfig((prev) => ({
      ...cloneTeasersConfig(prev),
      locales: {
        ...prev.locales,
        [lang]: { ...prev.locales[lang], bespoke: { ...prev.locales[lang].bespoke, [field]: value } },
      },
    }));
    setDraftTranslated((prev) => ({ ...prev, [lang]: false }));
  };

  const handleTranslate = async (from: AppLanguage, to: AppLanguage) => {
    if (isTranslating || isSaving) return;
    setIsTranslating(true);
    setStatus(null);
    const res = await translateTeasersCopyAction({ from, to, copy: draftConfig.locales[from] });
    setIsTranslating(false);

    if (!res.success || !res.translated) {
      setStatus({ kind: 'danger', msg: res.error || 'Translation unavailable. Edit manually.' });
      return;
    }

    const translatedCopy = res.translated;
    setUndoSnapshot({ targetLang: to, prev: cloneTeasersLocaleCopy(draftConfig.locales[to]) });
    setDraftConfig((prev) => ({
      ...cloneTeasersConfig(prev),
      locales: { ...prev.locales, [to]: cloneTeasersLocaleCopy(translatedCopy) },
    }));
    setDraftTranslated((prev) => ({ ...prev, [to]: true }));
    setStatus({ kind: 'ok', msg: labels.notices.translatedOk(from, to) });
  };

  const handleUndo = () => {
    if (!undoSnapshot) return;
    setDraftConfig((prev) => ({
      ...cloneTeasersConfig(prev),
      locales: { ...prev.locales, [undoSnapshot.targetLang]: cloneTeasersLocaleCopy(undoSnapshot.prev) },
    }));
    setDraftTranslated({ en: false, id: false });
    setUndoSnapshot(null);
    setStatus({ kind: 'info', msg: labels.notices.undoneOk });
  };

  const handleRestoreDefaults = () => {
    setDraftConfig(buildDefaultEditorialTeasersConfig());
    setDraftTranslated({ en: false, id: false });
    setUndoSnapshot(null);
    setStatus({ kind: 'info', msg: labels.notices.restoredSeed });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving || isTranslating) return;
    setIsSaving(true);
    setStatus(null);
    const { featuredArticleId, journalCtaHref, bespokeCtaHref, locales } = draftConfig;
    const res = await saveEditorialTeasersAction({ featuredArticleId, journalCtaHref, bespokeCtaHref, locales });
    setIsSaving(false);

    if (!res.success || !res.data) {
      setStatus({ kind: 'danger', msg: res.error || 'Failed to save changes.' });
      return;
    }

    const updated = cloneTeasersConfig(res.data);
    setSavedConfig(updated);
    setDraftConfig(cloneTeasersConfig(updated));
    setDraftTranslated({ en: false, id: false });
    setUndoSnapshot(null);
    setStatus({ kind: 'ok', msg: labels.notices.savedOk });
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {migrationMissing && (
        <div className="rounded-xl border px-4 py-3 text-xs leading-relaxed" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', borderColor: 'var(--danger-border)' }}>
          {labels.migrationMissingWarning}
        </div>
      )}

      {isPinnedDraftOrMissing && (
        <div className="rounded-xl border px-4 py-3 text-xs leading-relaxed" style={{ backgroundColor: 'var(--info-bg)', color: 'var(--info-text)', borderColor: 'var(--info-border)' }}>
          {labels.draftPinWarning}
        </div>
      )}

      <form onSubmit={handleSave} className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-5 space-y-5">
        <TeasersPinRoutesCard
          featuredArticleId={draftConfig.featuredArticleId}
          journalCtaHref={draftConfig.journalCtaHref}
          bespokeCtaHref={draftConfig.bespokeCtaHref}
          articles={articles}
          labels={labels}
          onChangeFeaturedArticle={(featuredArticleId) => setDraftConfig((prev) => ({ ...cloneTeasersConfig(prev), featuredArticleId }))}
          onChangeJournalHref={(journalCtaHref) => setDraftConfig((prev) => ({ ...cloneTeasersConfig(prev), journalCtaHref }))}
          onChangeBespokeHref={(bespokeCtaHref) => setDraftConfig((prev) => ({ ...cloneTeasersConfig(prev), bespokeCtaHref }))}
        />

        <TeasersColumnsForm
          locales={draftConfig.locales}
          draftTranslated={draftTranslated}
          isDirty={isDirty}
          hasUndoSnapshot={Boolean(undoSnapshot)}
          isTranslating={isTranslating}
          isSaving={isSaving}
          labels={labels}
          onChangeJournal={handleJournalField}
          onChangeBespoke={handleBespokeField}
          onTranslate={handleTranslate}
          onUndo={handleUndo}
          onRestoreDefaults={handleRestoreDefaults}
        />

        {status && (
          <div className="flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs" style={{ backgroundColor: `var(--${status.kind}-bg)`, color: `var(--${status.kind}-text)`, borderColor: `var(--${status.kind}-border)` }}>
            <span>{status.msg}</span>
            <button type="button" onClick={() => setStatus(null)} className="font-mono text-[10px] uppercase hover:underline cursor-pointer">
              {labels.dismissBtn}
            </button>
          </div>
        )}

        <div className="pt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[var(--muted)]">{labels.notices.saveFooterHint}</span>
          <button type="submit" disabled={isSaving || isTranslating} className="rounded-xl bg-[var(--gold)] px-5 py-2.5 text-xs font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer">
            {isSaving ? labels.savingBtn : labels.saveBtn}
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">{labels.preview.eyebrow}</span>
            <p className="text-xs font-medium text-[var(--ink)] mt-0.5">{labels.preview.subtitle}</p>
          </div>
          <div className="inline-flex rounded-full border border-[var(--line)] bg-[var(--bg)] p-0.5 text-xs font-mono shrink-0">
            {(['en', 'id'] as const).map((langOption) => (
              <button key={langOption} type="button" onClick={() => setPreviewLang(langOption)} className={`px-3 py-1 rounded-full transition cursor-pointer ${previewLang === langOption ? 'bg-[var(--gold)] text-[var(--gold-ink)] font-semibold' : 'text-[var(--muted)] hover:text-[var(--ink)]'}`}>
                {langOption.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--bg)]">
          <LanguageContext.Provider value={{ lang: previewLang, mounted: true, setLanguage: () => {}, toggleLanguage: () => {}, t: getDictionary(previewLang) }}>
            <EditorialTeasers latestArticle={previewArticle} config={draftConfig} hideQuickEdit />
          </LanguageContext.Provider>
        </div>
      </div>
    </div>
  );
}
