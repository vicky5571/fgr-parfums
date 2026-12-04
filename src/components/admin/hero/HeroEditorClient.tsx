'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  HERO_ACT_IDS,
  type AppLanguage,
  type HeroActConfig,
  type HeroActId,
  type HeroLocaleCopy,
} from '../../../types/index.ts';
import { HERO_FIELD_LIMITS, buildDefaultHeroActs, cloneHeroAct, cloneLocaleCopy } from '../../../lib/hero-utils.ts';
import { saveHeroActAction, translateHeroCopyAction } from '../../../actions/hero.ts';
import { useLanguage } from '../../../lib/i18n/language-context.ts';
import { HeroActionToolbar, type HeroStatusBannerState } from './HeroActionToolbar.tsx';
import { HeroLocaleColumn } from './HeroLocaleColumn.tsx';
import { HeroRoutesCard } from './HeroRoutesCard.tsx';
import { HeroLivePreview } from './HeroLivePreview.tsx';

interface HeroEditorClientProps {
  initialActs: HeroActConfig[];
  initialActId?: HeroActId;
}

type DraftFlagMap = Record<HeroActId, { en: boolean; id: boolean }>;
type UndoMap = Partial<Record<HeroActId, { targetLang: AppLanguage; prev: HeroLocaleCopy }>>;

const EMPTY_FLAGS = (): DraftFlagMap => ({
  1: { en: false, id: false },
  2: { en: false, id: false },
  3: { en: false, id: false },
});

const serializeAct = (act: HeroActConfig) =>
  JSON.stringify({ locales: act.locales, primaryCtaHref: act.primaryCtaHref, secondaryCtaHref: act.secondaryCtaHref });

export function HeroEditorClient({ initialActs, initialActId = 1 }: HeroEditorClientProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const h = t.admin.ops.hero;

  const [savedActs, setSavedActs] = useState<HeroActConfig[]>(() => initialActs.map(cloneHeroAct));
  const [drafts, setDrafts] = useState<HeroActConfig[]>(() => initialActs.map(cloneHeroAct));
  const [activeActId, setActiveActId] = useState<HeroActId>(initialActId);
  const [previewLang, setPreviewLang] = useState<AppLanguage>('en');
  const [draftTranslated, setDraftTranslated] = useState<DraftFlagMap>(EMPTY_FLAGS);
  const [undoSnapshots, setUndoSnapshots] = useState<UndoMap>({});
  const [isTranslating, setIsTranslating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState<HeroStatusBannerState | null>(null);

  const currentAct = drafts.find((a) => a.id === activeActId) ?? drafts[0];
  const isDirty = (actId: HeroActId) => {
    const d = drafts.find((a) => a.id === actId);
    const s = savedActs.find((a) => a.id === actId);
    return Boolean(d && s && serializeAct(d) !== serializeAct(s));
  };

  const patchDraftAct = (actId: HeroActId, updater: (prev: HeroActConfig) => HeroActConfig) => {
    setDrafts((prev) => prev.map((item) => (item.id === actId ? updater(cloneHeroAct(item)) : item)));
  };

  const clearActMetadata = (actId: HeroActId) => {
    setDraftTranslated((prev) => ({ ...prev, [actId]: { en: false, id: false } }));
    setUndoSnapshots((prev) => {
      const next = { ...prev };
      delete next[actId];
      return next;
    });
  };

  const handleFieldChange = (lang: AppLanguage, field: keyof Omit<HeroLocaleCopy, 'pyramidNotes'>, value: string) => {
    patchDraftAct(activeActId, (act) => ({ ...act, locales: { ...act.locales, [lang]: { ...act.locales[lang], [field]: value } } }));
    setDraftTranslated((prev) => ({ ...prev, [activeActId]: { ...prev[activeActId], [lang]: false } }));
  };

  const handlePyramidChange = (lang: AppLanguage, rowIndex: number, prop: 'level' | 'notes', value: string) => {
    patchDraftAct(activeActId, (act) => {
      if (act.locales[lang].pyramidNotes[rowIndex]) act.locales[lang].pyramidNotes[rowIndex][prop] = value;
      return act;
    });
    setDraftTranslated((prev) => ({ ...prev, [activeActId]: { ...prev[activeActId], [lang]: false } }));
  };

  const handleAutoTranslate = async (from: AppLanguage, to: AppLanguage) => {
    if (isTranslating || isSaving) return;
    setIsTranslating(true);
    setStatus(null);
    const res = await translateHeroCopyAction({ actId: activeActId, from, to, copy: currentAct.locales[from] });
    setIsTranslating(false);

    if (!res.success || !res.translated) {
      setStatus({ kind: 'danger', msg: res.error || 'Translation unavailable. Edit manually.' });
      return;
    }

    const previousCopy = cloneLocaleCopy(currentAct.locales[to]);
    const nextCopy = res.translated;
    setUndoSnapshots((prev) => ({ ...prev, [activeActId]: { targetLang: to, prev: previousCopy } }));
    patchDraftAct(activeActId, (act) => ({ ...act, locales: { ...act.locales, [to]: cloneLocaleCopy(nextCopy) } }));
    setDraftTranslated((prev) => ({ ...prev, [activeActId]: { ...prev[activeActId], [to]: true } }));
    setStatus({ kind: 'ok', msg: h.notices.translatedOk(from, to) });
  };

  const handleUndoAutoTranslate = () => {
    const snap = undoSnapshots[activeActId];
    if (!snap) return;
    patchDraftAct(activeActId, (act) => ({ ...act, locales: { ...act.locales, [snap.targetLang]: cloneLocaleCopy(snap.prev) } }));
    clearActMetadata(activeActId);
    setStatus({ kind: 'info', msg: h.notices.undoneOk });
  };

  const handleRestoreSeed = () => {
    const seedAct = buildDefaultHeroActs().find((a) => a.id === activeActId)!;
    patchDraftAct(activeActId, () => cloneHeroAct(seedAct));
    clearActMetadata(activeActId);
    setStatus({ kind: 'info', msg: h.notices.restoredSeed(activeActId) });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving || isTranslating) return;
    setIsSaving(true);
    setStatus(null);
    const res = await saveHeroActAction({
      id: currentAct.id,
      locales: currentAct.locales,
      primaryCtaHref: currentAct.primaryCtaHref,
      secondaryCtaHref: currentAct.secondaryCtaHref,
    });
    setIsSaving(false);

    if (!res.success || !res.data) {
      setStatus({ kind: 'danger', msg: res.error || 'Failed to save changes.' });
      return;
    }

    const updated = res.data;
    setSavedActs((prev) => prev.map((a) => (a.id === updated.id ? cloneHeroAct(updated) : a)));
    setDrafts((prev) => prev.map((a) => (a.id === updated.id ? cloneHeroAct(updated) : a)));
    clearActMetadata(updated.id);
    setStatus({ kind: 'ok', msg: h.notices.savedOk(updated.id) });
    router.refresh();
  };

  const actDirty = isDirty(activeActId);
  const previewCopy = currentAct.locales[previewLang];
  const nearLimit =
    previewCopy.title.length > 52 ||
    previewCopy.body.length > Math.round(HERO_FIELD_LIMITS.body * 0.85);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {HERO_ACT_IDS.map((actId) => (
          <button
            key={actId}
            type="button"
            onClick={() => {
              setActiveActId(actId);
              setStatus(null);
            }}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-xs transition cursor-pointer ${
              actId === activeActId
                ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)] font-semibold'
                : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <span>{h.actNames[actId]}</span>
            {isDirty(actId) && <span className="h-1.5 w-1.5 rounded-full bg-[var(--gold)]" />}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <form onSubmit={handleSave} className="xl:col-span-7 rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-5 space-y-4">
          <HeroActionToolbar
            activeActId={activeActId}
            hasUndoSnapshot={Boolean(undoSnapshots[activeActId])}
            isTranslating={isTranslating}
            isSaving={isSaving}
            status={status}
            labels={h}
            onTranslate={handleAutoTranslate}
            onUndo={handleUndoAutoTranslate}
            onRestoreSeed={handleRestoreSeed}
            onDismissStatus={() => setStatus(null)}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(['id', 'en'] as const).map((lang) => (
              <HeroLocaleColumn
                key={lang}
                actId={activeActId}
                lang={lang}
                copy={currentAct.locales[lang]}
                isDraftTranslated={draftTranslated[activeActId][lang]}
                isDirty={actDirty}
                labels={h}
                onChangeField={handleFieldChange}
                onChangePyramidRow={handlePyramidChange}
              />
            ))}
          </div>

          <HeroRoutesCard
            actId={activeActId}
            primaryCtaHref={currentAct.primaryCtaHref}
            secondaryCtaHref={currentAct.secondaryCtaHref}
            nearLimit={nearLimit}
            labels={h}
            onChangeHref={(field, value) => patchDraftAct(activeActId, (act) => ({ ...act, [field]: value }))}
          />

          <div className="pt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[var(--muted)]">{h.notices.saveFooterHint}</span>
            <button
              type="submit"
              disabled={isSaving || isTranslating}
              className="rounded-xl bg-[var(--gold)] px-5 py-2.5 text-xs font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? h.savingBtn : h.saveBtn}
            </button>
          </div>
        </form>

        <div className="xl:col-span-5">
          <HeroLivePreview act={currentAct} previewLang={previewLang} onChangePreviewLang={setPreviewLang} labels={h} />
        </div>
      </div>
    </div>
  );
}
