'use client';

import React, { useId } from 'react';

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  id?: string;
  className?: string;
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  size = 'sm',
  id,
  className = '',
}: ToggleSwitchProps) {
  const autoId = useId();
  const controlId = id ?? autoId;
  const isSm = size === 'sm';

  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${className}`}
    >
      <button
        id={controlId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => {
          if (!disabled) onChange(!checked);
        }}
        className={`relative inline-flex shrink-0 items-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${
          disabled ? 'cursor-not-allowed' : 'cursor-pointer'
        } ${isSm ? 'h-5 w-9' : 'h-6 w-11'} ${
          checked
            ? 'bg-accent border-accent'
            : 'bg-surface-elevated border-hairline hover:border-accent/50'
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block rounded-full shadow-sm transition-transform duration-200 ${
            isSm ? 'h-3.5 w-3.5' : 'h-4.5 w-4.5'
          } ${
            checked
              ? isSm
                ? 'translate-x-4.5 bg-accent-ink'
                : 'translate-x-5.5 bg-accent-ink'
              : 'translate-x-0.5 bg-ink/80'
          }`}
        />
      </button>
      <label
        htmlFor={controlId}
        className={`flex flex-col leading-tight ${
          disabled ? 'cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        <span className={`${isSm ? 'text-xs' : 'text-sm'} font-medium text-ink`}>{label}</span>
        {description && <span className="text-[11px] text-muted mt-0.5">{description}</span>}
      </label>
    </div>
  );
}
