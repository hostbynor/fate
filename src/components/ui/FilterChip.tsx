'use client';

import React from 'react';

export interface FilterChipProps {
  active: boolean;
  onToggle: () => void;
  label: string;
  icon?: React.ReactNode;
  dotColor?: string;
  disabled?: boolean;
  className?: string;
}

export function FilterChip({
  active,
  onToggle,
  label,
  icon,
  dotColor,
  disabled = false,
  className = '',
}: FilterChipProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      disabled={disabled}
      onClick={() => {
        if (!disabled) onToggle();
      }}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${
        active
          ? 'border-ink/25 bg-surface text-ink shadow-xs ring-1 ring-ink/10 dark:border-accent dark:bg-accent/15 dark:text-ink'
          : 'border-hairline bg-surface-elevated/60 text-muted hover:text-ink hover:border-ink/20 dark:bg-surface'
      } ${className}`}
    >
      {dotColor && (
        <span
          aria-hidden="true"
          className="inline-block h-2 w-2 rounded-full shrink-0"
          style={{ backgroundColor: dotColor, opacity: active ? 1 : 0.45 }}
        />
      )}
      {icon && <span className="inline-flex shrink-0 items-center">{icon}</span>}
      <span>{label}</span>
    </button>
  );
}
