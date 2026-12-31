'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

export interface SelectFieldProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  id?: string;
  ariaLabel?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export function SelectField({
  value,
  onChange,
  options,
  id,
  ariaLabel,
  disabled = false,
  size = 'sm',
  className = '',
}: SelectFieldProps) {
  const autoId = useId();
  const buttonId = id ?? autoId;
  const listboxId = `${buttonId}-listbox`;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(() =>
    Math.max(
      0,
      options.findIndex((o) => o.value === value),
    ),
  );
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const handleToggle = () => {
    if (disabled) return;
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        const idx = options.findIndex((o) => o.value === value);
        setActiveIndex(idx >= 0 ? idx : 0);
      }
      return next;
    });
  };

  const handleSelect = (optValue: string) => {
    onChange(optValue);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        setOpen(false);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        const idx = options.findIndex((o) => o.value === value);
        setActiveIndex(idx >= 0 ? idx : 0);
      } else {
        setActiveIndex((prev) => (prev + 1) % Math.max(1, options.length));
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        const idx = options.findIndex((o) => o.value === value);
        setActiveIndex(idx >= 0 ? idx : 0);
      } else {
        setActiveIndex((prev) => (prev - 1 + options.length) % Math.max(1, options.length));
      }
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) {
        handleToggle();
      } else if (options[activeIndex]) {
        handleSelect(options[activeIndex].value);
      }
    }
  };

  const isSm = size === 'sm';

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={buttonId}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        className={`w-full inline-flex items-center justify-between gap-2 rounded-md border border-hairline bg-bg text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-accent/60'
        } ${isSm ? 'px-3 py-1.5 text-xs' : 'px-3 py-2 text-sm'}`}
      >
        <span className="truncate text-left">{selectedOption?.label ?? ''}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-muted shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-accent' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-labelledby={buttonId}
          className="absolute left-0 right-0 mt-1 max-h-64 overflow-y-auto bg-surface-elevated border border-hairline shadow-2xl rounded-lg py-1 z-50 min-w-[160px]"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isActive = idx === activeIndex;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => handleSelect(opt.value)}
                className={`px-3 py-1.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  isSm ? 'text-xs' : 'text-sm'
                } ${
                  isSelected
                    ? 'bg-accent/15 text-accent font-medium'
                    : isActive
                      ? 'bg-surface text-ink'
                      : 'text-ink hover:bg-surface'
                }`}
              >
                <span className="min-w-0">
                  <span className="block truncate">{opt.label}</span>
                  {opt.description && (
                    <span className="block text-[11px] text-muted truncate">{opt.description}</span>
                  )}
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
