'use client';

import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Shuffle, Sparkles } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAssistant } from '../AssistantContext.tsx';
import { TarotCardBack } from './TarotCardImage.tsx';
import type { Language } from '../../engines/types.ts';

interface TarotFanPickerProps {
  lang: Language;
  requiredCount: number;
  pickedFanIndices: number[];
  isShuffling?: boolean;
  onPickFanIndex: (fanIndex: number) => void;
  onReshuffleFan: () => void;
  onAutoComplete: () => void;
}

export const FAN_SIZE = 24;

export function TarotFanPicker({
  lang,
  requiredCount,
  pickedFanIndices,
  isShuffling = false,
  onPickFanIndex,
  onReshuffleFan,
  onAutoComplete,
}: TarotFanPickerProps) {
  const { isOpen, panelWidth } = useAssistant();
  const reducedMotion = useReducedMotion();
  const [manualExpanded, setManualExpanded] = useState(false);
  const pickedSet = useMemo(() => new Set(pickedFanIndices), [pickedFanIndices]);
  const remaining = Math.max(0, requiredCount - pickedFanIndices.length);
  const isComplete = remaining === 0;
  const isCollapsed = isComplete && !manualExpanded && !isShuffling;

  const handleReshuffle = () => {
    setManualExpanded(false);
    onReshuffleFan();
  };

  const dockStyle = {
    '--assistant-offset': isOpen ? `${panelWidth}px` : '0px',
  } as React.CSSProperties;

  if (isCollapsed) {
    return (
      <div
        style={dockStyle}
        className="fixed bottom-3 left-0 right-0 lg:right-[var(--assistant-offset,0px)] z-40 pointer-events-none flex justify-center px-4 transition-[right] duration-200"
      >
        <motion.div
          data-fan-hud
          initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          className="pointer-events-auto rounded-full border border-hairline bg-surface/95 backdrop-blur-md shadow-xl px-4 py-2 flex flex-wrap items-center gap-3 text-xs"
        >
          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
            <Sparkles className="w-3.5 h-3.5 text-accent shrink-0" />
            {lang === 'vi'
              ? `Đã chọn đủ ${pickedFanIndices.length}/${requiredCount} lá`
              : `Selected ${pickedFanIndices.length}/${requiredCount} cards`}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setManualExpanded(true)}
              className="px-2.5 py-1 rounded-full border border-hairline bg-bg hover:border-accent inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronUp className="w-3 h-3" />
              <span>{lang === 'vi' ? 'Mở lại quạt' : 'Reopen Fan'}</span>
            </button>
            <button
              type="button"
              onClick={handleReshuffle}
              className="px-2.5 py-1 rounded-full border border-hairline bg-bg hover:border-accent inline-flex items-center gap-1 cursor-pointer"
            >
              <Shuffle className="w-3 h-3" />
              <span>{lang === 'vi' ? 'Xáo quạt mới' : 'Reshuffle'}</span>
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div
      style={dockStyle}
      className="fixed bottom-0 left-0 right-0 lg:right-[var(--assistant-offset,0px)] z-40 pointer-events-none transition-[right] duration-200"
    >
      <div className="pointer-events-auto mx-auto w-full max-w-[1620px] pt-2 bg-gradient-to-t from-bg via-bg/94 to-transparent">
        {/* Compact Fan HUD */}
        <div
          data-fan-hud
          className="mx-auto max-w-4xl px-3 py-1 mb-0.5 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2">
            <span className="font-heading font-semibold text-ink">
              {lang === 'vi'
                ? `Xòe Quạt (${pickedFanIndices.length}/${requiredCount})`
                : `Fan (${pickedFanIndices.length}/${requiredCount})`}
            </span>
            <span className="text-muted hidden sm:inline">
              {isShuffling
                ? lang === 'vi'
                  ? 'Đang xáo bài và tụ ý niệm...'
                  : 'Shuffling deck & focusing intention...'
                : remaining > 0
                  ? lang === 'vi'
                    ? `Chọn thêm ${remaining} lá theo trực giác`
                    : `Pick ${remaining} more card(s)`
                  : lang === 'vi'
                    ? 'Đã chọn đủ lá'
                    : 'All positions filled'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {isComplete && (
              <button
                type="button"
                onClick={() => setManualExpanded(false)}
                className="px-2.5 py-1 rounded-md border border-hairline bg-surface hover:border-accent inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronDown className="w-3 h-3" />
                <span>{lang === 'vi' ? 'Thu gọn' : 'Collapse'}</span>
              </button>
            )}
            <button
              type="button"
              disabled={isShuffling}
              onClick={handleReshuffle}
              className="px-2.5 py-1 rounded-md border border-hairline bg-surface hover:border-accent disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer"
            >
              <Shuffle className="w-3 h-3" />
              <span>{lang === 'vi' ? 'Xáo quạt mới' : 'Reshuffle'}</span>
            </button>
            {remaining > 0 && (
              <button
                type="button"
                disabled={isShuffling}
                onClick={onAutoComplete}
                className="px-2.5 py-1 rounded-md bg-accent text-accent-ink hover:opacity-90 disabled:opacity-50 font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>{lang === 'vi' ? 'Rút nốt tự động' : 'Auto-Pick'}</span>
              </button>
            )}
          </div>
        </div>

        {/* 24-Card Wide Parabolic Fan Stage */}
        <div className="relative w-full h-[175px] md:h-[195px] xl:h-[210px] overflow-x-clip overflow-y-visible">
          {Array.from({ length: FAN_SIZE }, (_, idx) => {
            const norm = (idx / (FAN_SIZE - 1)) * 2 - 1; // -1..1
            const angle = norm * 22; // -22°..+22°
            const leftPct = 50 + norm * 35; // 15%..85%
            const arcDrop = norm * norm * 28;
            const bottomPx = -76 - arcDrop;
            const isPicked = pickedSet.has(idx);
            const disabled = isShuffling || isPicked || remaining === 0;
            const isLeftHalf = idx < FAN_SIZE / 2;
            const waveDelay = reducedMotion ? 0 : Math.abs(norm) * 0.12;

            return (
              <motion.button
                key={idx}
                type="button"
                data-fan-card
                disabled={disabled}
                onClick={() => onPickFanIndex(idx)}
                aria-label={`${lang === 'vi' ? 'Chọn lá thứ' : 'Pick fan card'} ${idx + 1}`}
                initial={false}
                animate={
                  isShuffling
                    ? reducedMotion
                      ? {
                          left: '50%',
                          bottom: 20,
                          x: '-50%',
                          y: 0,
                          rotate: 0,
                          scale: 1,
                          opacity: 1,
                        }
                      : {
                          left: '50%',
                          bottom: 20,
                          x: isLeftHalf ? ['-50%', '-78%', '-36%', '-50%'] : ['-50%', '-22%', '-64%', '-50%'],
                          y: [0, -8, -3, 0],
                          rotate: isLeftHalf ? [0, -8, 3, 0] : [0, 8, -3, 0],
                          scale: [1, 0.96, 1.02, 1],
                          opacity: 1,
                        }
                    : isPicked
                      ? {
                          left: `${leftPct}%`,
                          bottom: bottomPx,
                          x: '-50%',
                          y: -90,
                          rotate: 0,
                          scale: 0.92,
                          opacity: 0,
                        }
                      : {
                          left: `${leftPct}%`,
                          bottom: bottomPx,
                          x: '-50%',
                          y: 0,
                          rotate: angle,
                          scale: 1,
                          opacity: remaining > 0 ? 1 : 0.45,
                        }
                }
                whileHover={
                  !disabled && !reducedMotion
                    ? { y: -64, scale: 1.06, zIndex: 50, transition: { type: 'spring', stiffness: 360, damping: 24 } }
                    : undefined
                }
                transition={
                  isShuffling
                    ? {
                        duration: 0.85,
                        ease: [0.22, 1, 0.36, 1],
                        delay: (idx % 6) * 0.018,
                      }
                    : isPicked
                      ? { type: 'spring', stiffness: 280, damping: 24 }
                      : {
                          type: 'spring',
                          stiffness: 260,
                          damping: 26,
                          delay: waveDelay,
                        }
                }
                style={{ zIndex: idx + 1 }}
                className={`absolute w-[104px] md:w-[122px] lg:w-[132px] xl:w-[144px] aspect-[10/17] rounded-xl origin-bottom will-change-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  isPicked || isShuffling
                    ? 'pointer-events-none'
                    : remaining > 0
                      ? 'cursor-pointer shadow-lg'
                      : 'cursor-default'
                }`}
              >
                <TarotCardBack />
              </motion.button>
            );
          })}

          <AnimatePresence>
            {isShuffling && (
              <>
                <motion.div
                  key="fan-shimmer"
                  aria-hidden="true"
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: [0, 0.85, 0], scale: [0.88, 1.08, 1.15] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                  className="pointer-events-none absolute left-1/2 bottom-8 -translate-x-1/2 w-56 h-56 rounded-full bg-radial from-accent/35 via-accent/10 to-transparent z-40"
                />
                <motion.div
                  key="fan-status"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center z-50"
                >
                  <span className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-surface/95 text-accent border border-accent/40 shadow-lg backdrop-blur-xs">
                    {lang === 'vi' ? 'Đang xáo bài và tụ ý niệm...' : 'Shuffling deck & focusing intention...'}
                  </span>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
