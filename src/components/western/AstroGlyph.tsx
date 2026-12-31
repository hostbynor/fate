'use client';

import React from 'react';
import { ASTRO_GLYPHS } from '../../utils/astro-glyphs.ts';

interface AstroGlyphProps {
  glyphKey: string;
  size?: number;
  className?: string;
  strokeWidth?: number;
  title?: string;
}

export function AstroGlyph({
  glyphKey,
  size = 18,
  className = '',
  strokeWidth = 1.9,
  title,
}: AstroGlyphProps) {
  const def = ASTRO_GLYPHS[glyphKey];
  if (!def) return null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      aria-label={title}
      className={`inline-block shrink-0 ${className}`}
    >
      {title && <title>{title}</title>}
      {def.paths.map((d, idx) => (
        <path
          key={idx}
          d={d}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {(def.dots ?? []).map((dot, idx) => (
        <circle key={`dot-${idx}`} cx={dot.cx} cy={dot.cy} r={dot.r} fill="currentColor" />
      ))}
    </svg>
  );
}
