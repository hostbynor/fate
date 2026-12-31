'use client';

import React from 'react';
import { AstroGlyph } from '../western/AstroGlyph.tsx';

interface ZodiacEmblemSvgProps {
  signId: string;
  elementEn: 'Fire' | 'Earth' | 'Air' | 'Water';
  size?: number;
  active?: boolean;
  title?: string;
}

const ELEMENT_PALETTE: Record<
  'Fire' | 'Earth' | 'Air' | 'Water',
  { ring: string; bg: string; glyph: string }
> = {
  Fire: {
    ring: 'border-[#C8443C]/45',
    bg: 'bg-[#C8443C]/10',
    glyph: 'text-[#C8443C]',
  },
  Earth: {
    ring: 'border-[#9C7628]/45',
    bg: 'bg-[#9C7628]/10',
    glyph: 'text-[#9C7628]',
  },
  Air: {
    ring: 'border-[#3B73A8]/45',
    bg: 'bg-[#3B73A8]/10',
    glyph: 'text-[#3B73A8]',
  },
  Water: {
    ring: 'border-[#4D5FA8]/45',
    bg: 'bg-[#4D5FA8]/10',
    glyph: 'text-[#4D5FA8]',
  },
};

export function ZodiacEmblemSvg({
  signId,
  elementEn,
  size = 36,
  active = false,
  title,
}: ZodiacEmblemSvgProps) {
  const palette = ELEMENT_PALETTE[elementEn] ?? ELEMENT_PALETTE.Fire;
  const glyphSize = Math.round(size * 0.56);

  return (
    <span
      style={{ width: size, height: size }}
      className={`relative inline-flex items-center justify-center rounded-full border ${
        active ? 'border-accent ring-2 ring-accent/25' : palette.ring
      } ${palette.bg} shrink-0`}
      title={title}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[3px] rounded-full border border-current opacity-20"
      />
      <AstroGlyph
        glyphKey={signId}
        size={glyphSize}
        strokeWidth={2}
        className={palette.glyph}
        title={title}
      />
    </span>
  );
}
