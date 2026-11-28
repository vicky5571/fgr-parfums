import React from 'react';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: React.ReactNode;
  description?: string;
  accentColor?: 'amber' | 'emerald';
  containerClassName?: string;
}

export function Checkbox({
  label,
  description,
  accentColor = 'amber',
  containerClassName = '',
  className = '',
  disabled,
  checked,
  id,
  ...props
}: CheckboxProps) {
  const generatedId = React.useId();
  const inputId = id || generatedId;

  const accentStyles =
    accentColor === 'emerald'
      ? 'peer-checked:bg-[var(--ok-solid)] peer-checked:border-[var(--ok-solid)] text-[var(--gold-ink)]'
      : 'peer-checked:bg-[var(--gold)] peer-checked:border-[var(--gold)] text-[var(--gold-ink)]';

  return (
    <label
      htmlFor={inputId}
      className={`inline-flex items-start gap-2.5 cursor-pointer select-none group min-h-[36px] py-1 ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${containerClassName}`}
    >
      <div className="relative flex items-center pt-0.5">
        <input
          type="checkbox"
          id={inputId}
          disabled={disabled}
          checked={checked}
          className="sr-only peer"
          {...props}
        />
        <span
          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border border-[var(--control-line)] bg-[var(--bg)] transition-all duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--gold)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[var(--bg)] peer-checked:[&>svg]:opacity-100 ${accentStyles} ${className}`}
        >
          <svg
            className={`h-3 w-3 transition-opacity duration-150 ${checked ? 'opacity-100' : 'opacity-0'}`}
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="2.5 6 4.5 8.5 9.5 3.5" />
          </svg>
        </span>
      </div>

      {(label || description) && (
        <div className="flex flex-col">
          {label && (
            <span className="text-xs sm:text-sm text-[var(--ink)]/85 font-sans group-hover:text-[var(--ink)] transition-colors">
              {label}
            </span>
          )}
          {description && (
            <span className="font-mono text-[10px] text-[var(--muted)] mt-0.5">
              {description}
            </span>
          )}
        </div>
      )}
    </label>
  );
}
