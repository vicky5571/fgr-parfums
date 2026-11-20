'use client';

import React from 'react';
import Link from 'next/link';

export type InteractiveHoverButtonVariant = 'default' | 'amber' | 'accent';

export interface InteractiveHoverButtonProps {
  href?: string;
  variant?: InteractiveHoverButtonVariant;
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  'aria-label'?: string;
}

const variantStyles: Record<
  InteractiveHoverButtonVariant,
  {
    border: string;
    dot: string;
    hoverText: string;
    focusOutline: string;
  }
> = {
  default: {
    border: 'border-[var(--line)] hover:border-[var(--ink)]',
    dot: 'bg-[var(--ink)]',
    hoverText: 'text-[var(--bg)]',
    focusOutline: 'focus-visible:outline-[var(--ink)]',
  },
  amber: {
    border: 'border-amber-500/40 hover:border-amber-500',
    dot: 'bg-amber-500',
    hoverText: 'text-neutral-950 font-semibold',
    focusOutline: 'focus-visible:outline-amber-500',
  },
  accent: {
    border: 'border-[var(--line)] hover:border-[var(--accent)]',
    dot: 'bg-[var(--accent)]',
    hoverText: 'text-[var(--bg)]',
    focusOutline: 'focus-visible:outline-[var(--accent)]',
  },
};

/**
 * MagicUI-style interactive hover button adapted for FRG design tokens.
 * A small accent dot expands to fill the pill on hover while the label
 * slides right and a duplicate label with a trailing arrow slides into place.
 * Supports both Next.js SPA Link navigation and standard button actions.
 */
export function InteractiveHoverButton({
  href,
  variant = 'default',
  children,
  className = '',
  onClick,
  type = 'button',
  disabled,
  'aria-label': ariaLabel,
}: InteractiveHoverButtonProps) {
  const v = variantStyles[variant] || variantStyles.default;

  const baseClassName = `group relative inline-flex w-auto cursor-pointer items-center justify-center overflow-hidden rounded-full border bg-[var(--bg)] px-7 py-3 text-center text-sm font-semibold text-[var(--ink)] transition-colors duration-300 disabled:pointer-events-none disabled:opacity-50 ${v.border} ${v.focusOutline} focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`;

  const innerContent = (
    <>
      {/* Initial state: small dot + label */}
      <div className="flex items-center justify-center gap-2">
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${v.dot} transition-transform duration-300 ease-out group-hover:scale-[100.8]`}
          aria-hidden="true"
        />
        <span className="inline-block whitespace-nowrap transition-all duration-300 ease-out group-hover:translate-x-12 group-hover:opacity-0">
          {children}
        </span>
      </div>

      {/* Hover state: label + arrow */}
      <div
        className={`absolute inset-0 z-10 flex translate-x-12 items-center justify-center gap-2 px-6 ${v.hoverText} opacity-0 transition-all duration-300 ease-out group-hover:translate-x-0 group-hover:opacity-100`}
        aria-hidden="true"
      >
        <span className="whitespace-nowrap">{children}</span>
        <svg
          className="h-4 w-4 shrink-0 stroke-current"
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      </div>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={baseClassName}
        onClick={onClick}
        aria-label={ariaLabel}
      >
        {innerContent}
      </Link>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      className={baseClassName}
      onClick={onClick}
      aria-label={ariaLabel}
    >
      {innerContent}
    </button>
  );
}
