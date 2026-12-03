'use client';

import React, { useState } from 'react';

interface PasswordInputProps {
  id: string;
  name: string;
  label: string;
  labelAction?: React.ReactNode;
  value?: string;
  onChange?: (value: string) => void;
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
  placeholder?: string;
  hint?: string;
  showAria: string;
  hideAria: string;
}

export function PasswordInput({
  id,
  name,
  label,
  labelAction,
  value,
  onChange,
  required = false,
  minLength,
  autoComplete,
  placeholder = '',
  hint,
  showAria,
  hideAria,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const hintId = hint ? `${id}-hint` : undefined;

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label
          htmlFor={id}
          className="block text-xs font-semibold uppercase tracking-wider text-[var(--muted)]"
        >
          {label}
        </label>
        {labelAction}
      </div>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          name={name}
          value={value}
          onChange={onChange ? (e) => onChange(e.target.value) : undefined}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
          aria-describedby={hintId}
          placeholder={placeholder || undefined}
          className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] pl-4 pr-11 py-2.5 text-sm text-[var(--ink)] placeholder:font-normal placeholder:text-[var(--muted)]/75 focus:border-[var(--gold)] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? hideAria : showAria}
          aria-pressed={visible}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
            {visible ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 3l18 18M10.58 10.58a2 2 0 102.83 2.83M9.88 5.09A9.77 9.77 0 0112 4.5c4.77 0 8.77 3.04 10 7.5a9.98 9.98 0 01-2.16 3.59M6.61 6.61A10.04 10.04 0 002 12c1.23 4.46 5.23 7.5 10 7.5 1.78 0 3.45-.42 4.92-1.17"
              />
            ) : (
              <>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"
                />
                <circle cx="12" cy="12" r="3" />
              </>
            )}
          </svg>
        </button>
      </div>
      {hint && (
        <p id={hintId} className="mt-1.5 text-[11px] text-[var(--muted)]">
          {hint}
        </p>
      )}
    </div>
  );
}
