'use client';

import React, { useId } from 'react';
import { Minus, Plus } from 'lucide-react';

export interface NumberStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  id?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

export function NumberStepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  id,
  ariaLabel,
  disabled = false,
  className = '',
}: NumberStepperProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  const clamp = (n: number): number => {
    let next = n;
    if (min !== undefined) next = Math.max(min, next);
    if (max !== undefined) next = Math.min(max, next);
    // Avoid float drift for fractional steps (e.g. 0.01)
    const decimals = String(step).includes('.') ? String(step).split('.')[1].length : 0;
    return decimals > 0 ? Number(next.toFixed(decimals)) : next;
  };

  const handleDecrement = () => {
    if (disabled) return;
    onChange(clamp(value - step));
  };

  const handleIncrement = () => {
    if (disabled) return;
    onChange(clamp(value + step));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.trim();
    if (raw === '' || raw === '-' || raw === '.') return;
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      onChange(clamp(parsed));
    }
  };

  const canDecrement = !disabled && (min === undefined || value > min);
  const canIncrement = !disabled && (max === undefined || value < max);

  return (
    <div
      className={`inline-flex items-center rounded-md border border-hairline bg-bg overflow-hidden focus-within:ring-2 focus-within:ring-accent ${
        disabled ? 'opacity-50' : ''
      } ${className}`}
    >
      <button
        type="button"
        disabled={!canDecrement}
        onClick={handleDecrement}
        aria-label={ariaLabel ? `${ariaLabel} −` : 'Decrease'}
        className="px-2 py-1.5 text-muted hover:text-ink hover:bg-surface disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
      >
        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      <input
        id={inputId}
        type="text"
        inputMode="decimal"
        aria-label={ariaLabel}
        disabled={disabled}
        value={String(value)}
        onChange={handleInputChange}
        className="w-16 text-center font-data tabular-nums text-xs bg-transparent text-ink py-1.5 focus:outline-none"
      />
      <button
        type="button"
        disabled={!canIncrement}
        onClick={handleIncrement}
        aria-label={ariaLabel ? `${ariaLabel} +` : 'Increase'}
        className="px-2 py-1.5 text-muted hover:text-ink hover:bg-surface disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed transition-colors"
      >
        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
