'use client';

import React, { useState } from 'react';
import type { TarotCardData } from '../../engines/types.ts';

interface TarotCardImageProps {
  card: TarotCardData;
  reversed?: boolean;
  showReversedBadge?: boolean;
  className?: string;
}

export function TarotCardImage({
  card,
  reversed = false,
  showReversedBadge = true,
  className = '',
}: TarotCardImageProps) {
  const [failedSlug, setFailedSlug] = useState<string | null>(null);
  const hasFailed = failedSlug === card.slug;

  if (hasFailed) {
    return (
      <div
        className={`relative w-full h-full p-1.5 bg-[#F4ECD8] rounded-xl shadow-xl ring-1 ring-accent/45 ${className}`}
      >
        <div
          className={`w-full h-full flex flex-col items-center justify-between p-3 rounded-lg bg-[#1A1124] border border-[#D4AF6A]/40 text-center transition-transform duration-300 ${
            reversed ? 'rotate-180' : ''
          }`}
        >
          <span className="text-[9px] uppercase tracking-[0.18em] text-[#D4AF6A]">
            {card.arcana === 'Major' ? `ARCANA ${card.number}` : card.suit.toUpperCase()}
          </span>
          <div className="space-y-1">
            <p className="font-heading text-xs font-semibold text-[#F5EFE6]">{card.nameEn}</p>
            <p className="text-[10px] text-[#B8A6C9]">{card.nameVi}</p>
          </div>
          <span className="text-[9px] text-[#B8A6C9]">{card.astrologyCorrespEn}</span>
        </div>
        {reversed && showReversedBadge && (
          <span className="pointer-events-none absolute top-2.5 left-2.5 z-10 px-1.5 py-0.5 rounded-full text-[9px] font-semibold tracking-wide bg-[#1A1124]/85 text-[#F4ECD8] ring-1 ring-[#D4AF6A]/60 backdrop-blur-xs">
            Ngược
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full p-1.5 bg-[#F4ECD8] rounded-xl shadow-xl ring-1 ring-accent/45 ${className}`}
    >
      <div className="relative w-full h-full rounded-lg overflow-hidden bg-[#150E1E]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/tarot-asset/${card.slug}`}
          alt={card.nameEn}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailedSlug(card.slug)}
          className={`w-full h-full object-cover object-center rounded-lg block transition-transform duration-300 ${
            reversed ? 'rotate-180' : ''
          }`}
        />
      </div>
      {reversed && showReversedBadge && (
        <span className="pointer-events-none absolute top-2.5 left-2.5 z-10 px-1.5 py-0.5 rounded-full text-[9px] font-semibold tracking-wide bg-[#1A1124]/85 text-[#F4ECD8] ring-1 ring-[#D4AF6A]/60 backdrop-blur-xs">
          Ngược
        </span>
      )}
    </div>
  );
}

export function TarotCardBack({ className = '' }: { className?: string }) {
  return (
    <div
      className={`w-full h-full bg-[#1D1229] border border-[#D4AF6A]/75 rounded-xl overflow-hidden shadow-lg ${className}`}
    >
      <svg viewBox="0 0 160 272" className="w-full h-full block" aria-hidden="true">
        <rect
          x="6"
          y="6"
          width="148"
          height="260"
          rx="8"
          fill="#1D1229"
          stroke="#D4AF6A"
          strokeOpacity="0.7"
          strokeWidth="1.2"
        />
        <rect
          x="14"
          y="14"
          width="132"
          height="244"
          rx="4"
          fill="none"
          stroke="#D4AF6A"
          strokeOpacity="0.35"
          strokeWidth="0.9"
        />
        <circle cx="80" cy="136" r="42" fill="none" stroke="#D4AF6A" strokeOpacity="0.55" strokeWidth="1.1" />
        <circle cx="80" cy="136" r="22" fill="none" stroke="#C084FC" strokeOpacity="0.55" strokeWidth="1" />
        <path d="M80 48 L90 136 L80 224 L70 136 Z" fill="none" stroke="#D4AF6A" strokeOpacity="0.5" strokeWidth="1" />
        <path d="M32 136 L80 126 L128 136 L80 146 Z" fill="none" stroke="#D4AF6A" strokeOpacity="0.5" strokeWidth="1" />
        <circle cx="80" cy="136" r="4" fill="#D4AF6A" />
        <text x="80" y="34" textAnchor="middle" fill="#D4AF6A" fontSize="8.5" letterSpacing="2.2">
          MINH KÍNH
        </text>
        <text x="80" y="244" textAnchor="middle" fill="#B8A6C9" fontSize="7.5" letterSpacing="1.8">
          ARCANA · LXXVIII
        </text>
      </svg>
    </div>
  );
}
