'use client';

import React, { useState, useRef, useEffect, useId, useCallback } from 'react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  size?: 'sm' | 'md';
  align?: 'bottom' | 'top';
}

export function Select({
  id,
  name,
  value,
  onChange,
  options,
  placeholder = 'Pilih opsi...',
  label,
  disabled = false,
  required = false,
  className = '',
  size = 'md',
  align = 'bottom',
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);

  const generatedId = useId();
  const selectId = id || generatedId;
  const listboxId = `${selectId}-listbox`;

  const selectedOption = options.find((opt) => opt.value === value);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setFocusedIndex(-1);
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        handleClose();
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, handleClose]);

  const handleSelect = (optValue: string, isDisabled?: boolean) => {
    if (disabled || isDisabled) return;
    onChange(optValue);
    handleClose();
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!isOpen) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        setIsOpen(true);
        const idx = options.findIndex((o) => o.value === value);
        setFocusedIndex(idx >= 0 ? idx : 0);
      }
      return;
    }

    if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.preventDefault();
      handleClose();
      triggerRef.current?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedIndex((prev) => (prev < options.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedIndex((prev) => (prev > 0 ? prev - 1 : options.length - 1));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (focusedIndex >= 0 && focusedIndex < options.length) {
        handleSelect(options[focusedIndex].value, options[focusedIndex].disabled);
      }
    }
  };

  const isSm = size === 'sm';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {name && <input type="hidden" name={name} value={value} required={required} />}
      {label && (
        <label
          id={`${selectId}-label`}
          htmlFor={selectId}
          className="block font-mono text-xs uppercase tracking-wider text-[var(--muted)] mb-1.5"
        >
          {label}
        </label>
      )}
      <button
        ref={triggerRef}
        id={selectId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-labelledby={label ? `${selectId}-label` : undefined}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`w-full flex items-center justify-between rounded-xl border border-[var(--control-line)] bg-[var(--surface)] text-[var(--ink)] transition-colors focus:border-[var(--gold)] focus:outline-none cursor-pointer ${
          isSm ? 'px-2.5 py-1.5 text-xs' : 'px-4 py-2.5 text-sm'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-[var(--ink)]/60'}`}
      >
        <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        <svg
          className={`w-4 h-4 text-[var(--muted)] shrink-0 ml-2 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[var(--gold)]' : ''
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <ul
          ref={listboxRef}
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          className={`absolute left-0 right-0 z-50 rounded-xl border border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-md py-1.5 [box-shadow:var(--panel-shadow)] max-h-60 overflow-y-auto focus:outline-none ${
            align === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
        >
          {options.map((option, idx) => {
            const isSelected = option.value === value;
            const isFocused = idx === focusedIndex;
            return (
              <li
                key={option.value}
                role="option"
                aria-selected={isSelected}
                aria-disabled={option.disabled}
                onClick={() => handleSelect(option.value, option.disabled)}
                onMouseEnter={() => setFocusedIndex(idx)}
                className={`flex items-center justify-between px-3.5 py-2 cursor-pointer select-none transition-colors ${
                  isSm ? 'text-xs' : 'text-sm'
                } ${
                  isSelected
                    ? 'bg-[var(--gold-soft)] text-[var(--gold-strong)] font-medium'
                    : isFocused
                      ? 'bg-[var(--surface-hover)] text-[var(--ink)]'
                      : 'text-[var(--ink)]/90'
                } ${option.disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
              >
                <span className="truncate">{option.label}</span>
                {isSelected && (
                  <svg className="w-3.5 h-3.5 text-[var(--gold-strong)] shrink-0 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
