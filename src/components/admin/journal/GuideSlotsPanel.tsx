'use client';

import React from 'react';
import Link from 'next/link';
import {
  OLFACTORY_GUIDE_SLOT_NUMBERS,
  type JournalArticle,
  type OlfactoryGuideSlotIds,
  type OlfactoryGuideSlotNumber,
} from '../../../types/index.ts';
import type { AdminGuideMessages } from '../../../lib/i18n/admin-guide.ts';
import { Select } from '../../ui/Select.tsx';

interface GuideSlotsPanelProps {
  slots: OlfactoryGuideSlotIds;
  articles: JournalArticle[];
  labels: AdminGuideMessages;
  onAssignSlot: (slotNumber: OlfactoryGuideSlotNumber, articleId: string | null) => void;
  onSwapSlots: (slotA: OlfactoryGuideSlotNumber, slotB: OlfactoryGuideSlotNumber) => void;
}

const SLOT_KEYS: Record<OlfactoryGuideSlotNumber, keyof OlfactoryGuideSlotIds> = {
  1: 'slot1ArticleId',
  2: 'slot2ArticleId',
  3: 'slot3ArticleId',
};

export function GuideSlotsPanel({
  slots,
  articles,
  labels,
  onAssignSlot,
  onSwapSlots,
}: GuideSlotsPanelProps) {
  const articleMap = new Map(articles.map((a) => [a.id, a]));
  const publishedArticles = articles.filter((a) => a.isPublished !== false);

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-4">
      <div className="border-b border-[var(--line)] pb-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]">
          {labels.slots.heading}
        </span>
        <p className="mt-1 text-xs text-[var(--muted)]">{labels.slots.subheading}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {OLFACTORY_GUIDE_SLOT_NUMBERS.map((slotNum) => {
          const currentId = slots[SLOT_KEYS[slotNum]];
          const currentArticle = currentId ? articleMap.get(currentId) : undefined;
          const isCurrentDraft = Boolean(currentArticle && currentArticle.isPublished === false);

          const otherSlotById = new Map<string, OlfactoryGuideSlotNumber>();
          for (const other of OLFACTORY_GUIDE_SLOT_NUMBERS) {
            if (other === slotNum) continue;
            const otherId = slots[SLOT_KEYS[other]];
            if (otherId) otherSlotById.set(otherId, other);
          }

          const options = [
            { value: '', label: labels.slots.emptyOption },
            ...publishedArticles.map((art) => {
              const otherSlot = otherSlotById.get(art.id);
              return {
                value: art.id,
                label: otherSlot ? `${art.title} ${labels.slots.inOtherSlotSuffix(otherSlot)}` : art.title,
              };
            }),
          ];

          if (currentArticle && isCurrentDraft) {
            options.splice(1, 0, {
              value: currentArticle.id,
              label: `${currentArticle.title} (Draft)`,
            });
          }

          return (
            <div key={slotNum} className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3.5 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--gold-strong)]">
                    {labels.slots.slotTitle(slotNum)}
                  </span>
                  {currentArticle && (
                    <Link
                      href={`/admin/journal/${currentArticle.id}/edit`}
                      className="font-mono text-[10px] text-[var(--muted)] hover:text-[var(--gold-strong)]"
                    >
                      {labels.slots.editArticleLink}
                    </Link>
                  )}
                </div>

                <Select
                  value={currentId ?? ''}
                  onChange={(val) => onAssignSlot(slotNum, val || null)}
                  options={options}
                  placeholder={labels.slots.emptyOption}
                  size="sm"
                />

                {currentArticle && (
                  <div className="font-mono text-[10px] text-[var(--muted)] truncate">
                    {currentArticle.category.replace(/_/g, ' ')} · /{currentArticle.slug}
                  </div>
                )}

                {isCurrentDraft && (
                  <div
                    className="rounded-lg border px-2.5 py-1.5 text-[11px]"
                    style={{
                      backgroundColor: 'var(--danger-bg)',
                      color: 'var(--danger-text)',
                      borderColor: 'var(--danger-border)',
                    }}
                  >
                    {labels.slots.draftHiddenWarning}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-[var(--line)] font-mono text-[10px]">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={slotNum === 1}
                    onClick={() => onSwapSlots(slotNum, (slotNum - 1) as OlfactoryGuideSlotNumber)}
                    className="rounded border border-[var(--control-line)] px-2 py-1 text-[var(--ink)] hover:border-[var(--gold)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {labels.slots.moveUpBtn}
                  </button>
                  <button
                    type="button"
                    disabled={slotNum === 3}
                    onClick={() => onSwapSlots(slotNum, (slotNum + 1) as OlfactoryGuideSlotNumber)}
                    className="rounded border border-[var(--control-line)] px-2 py-1 text-[var(--ink)] hover:border-[var(--gold)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {labels.slots.moveDownBtn}
                  </button>
                </div>
                {currentId && (
                  <button
                    type="button"
                    onClick={() => onAssignSlot(slotNum, null)}
                    className="rounded border border-[var(--line)] px-2 py-1 text-[var(--muted)] hover:border-[var(--danger-border)] hover:text-[var(--danger-text)] cursor-pointer"
                  >
                    {labels.slots.clearBtn}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
