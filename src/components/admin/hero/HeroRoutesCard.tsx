'use client';

import React from 'react';
import type { HeroActId } from '../../../types/index.ts';
import type { AdminHeroMessages } from '../../../lib/i18n/admin-hero.ts';
import { HERO_FIELD_LIMITS } from '../../../lib/hero-utils.ts';

interface HeroRoutesCardProps {
  actId: HeroActId;
  primaryCtaHref: string;
  secondaryCtaHref: string;
  nearLimit: boolean;
  labels: AdminHeroMessages;
  onChangeHref: (field: 'primaryCtaHref' | 'secondaryCtaHref', value: string) => void;
}

const HREF_INPUT_CLS =
  'w-full rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none';

export function HeroRoutesCard({
  actId,
  primaryCtaHref,
  secondaryCtaHref,
  nearLimit,
  labels,
  onChangeHref,
}: HeroRoutesCardProps) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
          {labels.fields.sharedRoutesTitle}
        </span>
        <span
          className={`font-mono text-[10px] px-2 py-0.5 rounded-full border ${
            nearLimit
              ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]'
              : 'border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)]'
          }`}
        >
          {nearLimit ? labels.safety.nearLimit : labels.safety.safe}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            {labels.fields.primaryCtaHref}
          </label>
          <input
            type="text"
            maxLength={HERO_FIELD_LIMITS.href}
            value={primaryCtaHref}
            onChange={(e) => onChangeHref('primaryCtaHref', e.target.value)}
            className={HREF_INPUT_CLS}
          />
        </div>
        {actId === 3 && (
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
              {labels.fields.secondaryCtaHref}
            </label>
            <input
              type="text"
              maxLength={HERO_FIELD_LIMITS.href}
              value={secondaryCtaHref}
              onChange={(e) => onChangeHref('secondaryCtaHref', e.target.value)}
              className={HREF_INPUT_CLS}
            />
          </div>
        )}
      </div>

      <p className="text-[11px] text-[var(--muted)]">{labels.fields.hrefHint}</p>
    </div>
  );
}
