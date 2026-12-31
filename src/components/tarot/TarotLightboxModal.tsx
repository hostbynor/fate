'use client';

import React, { useState } from 'react';
import { RotateCw, X } from 'lucide-react';
import { TarotCardImage } from './TarotCardImage.tsx';
import type { DrawnTarotCard, Language } from '../../engines/types.ts';

interface TarotLightboxModalProps {
  drawnCard: DrawnTarotCard | null;
  lang: Language;
  onClose: () => void;
}

export function TarotLightboxModal({ drawnCard, lang, onClose }: TarotLightboxModalProps) {
  const [toggledCardKey, setToggledCardKey] = useState<string | null>(null);

  if (!drawnCard) return null;

  const currentKey = `${drawnCard.card.id}-${drawnCard.positionIndex}`;
  const displayReversed = toggledCardKey === currentKey ? !drawnCard.isReversed : drawnCard.isReversed;
  const { card } = drawnCard;
  const keywords = displayReversed
    ? lang === 'vi'
      ? card.keywordsReversedVi
      : card.keywordsReversedEn
    : lang === 'vi'
      ? card.keywordsUprightVi
      : card.keywordsUprightEn;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'vi' ? `Chi tiết lá bài ${card.nameVi}` : `Inspect ${card.nameEn}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl border border-hairline bg-bg text-ink shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-hairline bg-surface">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-accent font-medium">
              {lang === 'vi' ? drawnCard.positionNameVi : drawnCard.positionNameEn} ·{' '}
              {displayReversed
                ? lang === 'vi'
                  ? 'Chiều Ngược'
                  : 'Reversed'
                : lang === 'vi'
                  ? 'Chiều Xuôi'
                  : 'Upright'}
            </p>
            <h2 className="font-heading text-xl font-semibold text-ink">
              {lang === 'vi' ? card.nameVi : card.nameEn}
              <span className="ml-2 text-sm font-normal text-muted">({card.nameEn})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'vi' ? 'Đóng phóng to lá bài' : 'Close card lightbox'}
            className="p-2 rounded-md text-muted hover:text-ink hover:bg-bg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-5 flex flex-col items-center space-y-3">
            <div className="w-full max-w-[250px] aspect-[10/17]">
              <TarotCardImage card={card} reversed={displayReversed} />
            </div>
            <button
              type="button"
              onClick={() =>
                setToggledCardKey((prev) => (prev === currentKey ? null : currentKey))
              }
              className="px-3 py-1.5 text-xs rounded-md border border-hairline bg-surface hover:border-accent inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>
                {lang === 'vi' ? 'Xoay xem chiều ngược/xuôi' : 'Flip Upright / Reversed View'}
              </span>
            </button>
            <p className="text-[11px] text-muted text-center">
              Rider–Waite–Smith · {lang === 'vi' ? card.astrologyCorrespVi : card.astrologyCorrespEn}
            </p>
          </div>

          <div className="md:col-span-7 space-y-4 text-sm">
            <div className="flex flex-wrap gap-1.5">
              {keywords.map((kw) => (
                <span
                  key={kw}
                  className="text-xs px-2.5 py-1 rounded-md border border-hairline bg-surface text-ink"
                >
                  {kw}
                </span>
              ))}
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-accent">
                {lang === 'vi' ? 'Thông điệp cốt lõi' : 'Core Meaning'}
              </h3>
              <p className="text-ink leading-relaxed">
                {displayReversed
                  ? lang === 'vi'
                    ? card.meaningReversedVi
                    : card.meaningReversedEn
                  : lang === 'vi'
                    ? card.meaningUprightVi
                    : card.meaningUprightEn}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 text-xs">
              <div className="rounded-md bg-surface border border-hairline p-3 space-y-1">
                <p className="font-semibold text-accent">{lang === 'vi' ? 'Tình cảm' : 'Love & Bonds'}</p>
                <p className="text-muted leading-relaxed">{lang === 'vi' ? card.loveVi : card.loveEn}</p>
              </div>
              <div className="rounded-md bg-surface border border-hairline p-3 space-y-1">
                <p className="font-semibold text-accent">{lang === 'vi' ? 'Sự nghiệp' : 'Career & Craft'}</p>
                <p className="text-muted leading-relaxed">{lang === 'vi' ? card.careerVi : card.careerEn}</p>
              </div>
              <div className="rounded-md bg-surface border border-hairline p-3 space-y-1">
                <p className="font-semibold text-accent">{lang === 'vi' ? 'Chiêm nghiệm nội tâm' : 'Inner Contemplation'}</p>
                <p className="text-muted leading-relaxed">{lang === 'vi' ? card.spiritVi : card.spiritEn}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
