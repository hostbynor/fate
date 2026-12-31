'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Eye,
  Hand,
  Maximize2,
  MessageSquare,
  RotateCw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAppContext } from './AppContext.tsx';
import { useAssistant, useRegisterReadingContext } from './AssistantContext.tsx';
import {
  drawTarotSpread,
  linkTarotToNatalChart,
  TAROT_SPREADS,
} from '../engines/tarot.ts';
import { FULL_TAROT_DECK } from '../engines/tarot-deck-data.ts';
import { calculateWesternChart } from '../engines/western.ts';
import type { DrawnTarotCard, TarotSpreadType } from '../engines/types.ts';
import { authFetch } from '../lib/auth-client.ts';
import { ToggleSwitch } from './ui/ToggleSwitch.tsx';
import { TarotCardBack, TarotCardImage } from './tarot/TarotCardImage.tsx';
import { FAN_SIZE, TarotFanPicker } from './tarot/TarotFanPicker.tsx';
import { TarotLightboxModal } from './tarot/TarotLightboxModal.tsx';

type ShufflePhase = 'idle' | 'shuffling' | 'dealing' | 'ready';

const DECK_LAYERS = [0, 1, 2, 3, 4, 5, 6];

const SHORT_SPREAD_LABELS: Record<TarotSpreadType, { vi: string; en: string }> = {
  one_card: { vi: '1 Lá', en: '1 Card' },
  three_card: { vi: '3 Lá', en: '3 Cards' },
  love: { vi: '5 Lá Tình cảm', en: '5 Love' },
  career: { vi: '5 Lá Sự nghiệp', en: '5 Career' },
  celtic_cross: { vi: '10 Lá Celtic', en: '10 Celtic' },
};

function shuffleDeckIndices(count: number): number[] {
  const arr = Array.from({ length: count }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function TarotView() {
  const { lang, activeProfile, currentUser } = useAppContext();
  const { askAssistant } = useAssistant();
  const reducedMotion = useReducedMotion();

  const [spreadType, setSpreadType] = useState<TarotSpreadType>('three_card');
  const [drawMode, setDrawMode] = useState<'random' | 'fan'>('fan');
  const [allowReversed, setAllowReversed] = useState(true);
  const [intention, setIntention] = useState('');
  const [drawn, setDrawn] = useState<DrawnTarotCard[]>([]);
  const [shufflePhase, setShufflePhase] = useState<ShufflePhase>('ready');
  const [dealtCount, setDealtCount] = useState<number>(0);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [lightboxCard, setLightboxCard] = useState<DrawnTarotCard | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Fan spread state: 24 random deck indices
  const [fanDeckPool, setFanDeckPool] = useState<number[]>(() =>
    Array.from({ length: FAN_SIZE }, (_, i) => i),
  );
  const [pickedFanIndices, setPickedFanIndices] = useState<number[]>([]);

  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    setFanDeckPool(shuffleDeckIndices(FULL_TAROT_DECK.length).slice(0, FAN_SIZE));
    return () => clearTimers();
  }, []);

  const isBusy = shufflePhase === 'shuffling' || shufflePhase === 'dealing';
  const spreadConfig = TAROT_SPREADS[spreadType];
  const requiredCount = spreadConfig.positions.length;
  const flippedCards = useMemo(() => drawn.filter((d) => d.isFlipped), [drawn]);

  const natalChart = useMemo(
    () => (flippedCards.length > 0 ? calculateWesternChart(activeProfile, 'placidus') : null),
    [activeProfile, flippedCards.length],
  );

  const runFanShuffle = (nextSpread: TarotSpreadType = spreadType) => {
    if (isBusy) return;
    clearTimers();
    setSpreadType(nextSpread);
    setSavedNotice(null);
    setSelectedIndex(0);
    setPickedFanIndices([]);
    setDrawn([]);
    setDealtCount(0);

    if (reducedMotion) {
      setFanDeckPool(shuffleDeckIndices(FULL_TAROT_DECK.length).slice(0, FAN_SIZE));
      setShufflePhase('ready');
      return;
    }

    setShufflePhase('shuffling');
    const t = window.setTimeout(() => {
      setFanDeckPool(shuffleDeckIndices(FULL_TAROT_DECK.length).slice(0, FAN_SIZE));
      setShufflePhase('ready');
    }, 950);
    timersRef.current.push(t);
  };

  const runRandomShuffleAndDeal = (nextSpread: TarotSpreadType = spreadType) => {
    if (isBusy) return;
    clearTimers();
    setSpreadType(nextSpread);
    setSavedNotice(null);
    setSelectedIndex(0);

    const nextCards = drawTarotSpread(nextSpread, allowReversed);

    if (reducedMotion) {
      setDrawn(nextCards);
      setDealtCount(nextCards.length);
      setShufflePhase('ready');
      return;
    }

    setShufflePhase('shuffling');
    setDrawn([]);
    setDealtCount(0);

    const shuffleTimer = window.setTimeout(() => {
      setShufflePhase('dealing');
      setDrawn(nextCards);

      const staggerMs = nextSpread === 'celtic_cross' ? 80 : 120;
      nextCards.forEach((_, idx) => {
        const dealTimer = window.setTimeout(() => {
          setDealtCount(idx + 1);
        }, idx * staggerMs);
        timersRef.current.push(dealTimer);
      });

      const readyTimer = window.setTimeout(() => {
        setShufflePhase('ready');
      }, Math.max(0, nextCards.length - 1) * staggerMs + 380);
      timersRef.current.push(readyTimer);
    }, 950);

    timersRef.current.push(shuffleTimer);
  };

  const handleDrawNew = (nextSpread: TarotSpreadType = spreadType) => {
    if (drawMode === 'fan') {
      runFanShuffle(nextSpread);
    } else {
      runRandomShuffleAndDeal(nextSpread);
    }
  };

  const handleSwitchDrawMode = (mode: 'random' | 'fan') => {
    if (isBusy || mode === drawMode) return;
    clearTimers();
    setDrawMode(mode);
    setSavedNotice(null);
    setSelectedIndex(0);
    if (mode === 'fan') {
      setFanDeckPool(shuffleDeckIndices(FULL_TAROT_DECK.length).slice(0, FAN_SIZE));
      setPickedFanIndices([]);
      setDrawn([]);
      setDealtCount(0);
      setShufflePhase('ready');
    } else {
      const nextCards = drawTarotSpread(spreadType, allowReversed);
      setDrawn(nextCards);
      setDealtCount(nextCards.length);
      setShufflePhase('ready');
    }
  };

  const handlePickFanCard = (fanIndex: number) => {
    if (isBusy || pickedFanIndices.includes(fanIndex) || drawn.length >= requiredCount) return;
    const posIndex = drawn.length;
    const pos = spreadConfig.positions[posIndex];
    const deckIdx = fanDeckPool[fanIndex] ?? posIndex;
    const card = FULL_TAROT_DECK[deckIdx];
    const isReversed = allowReversed && Math.random() < 0.35;

    const newCard: DrawnTarotCard = {
      positionIndex: posIndex,
      positionNameVi: pos.nameVi,
      positionNameEn: pos.nameEn,
      positionDescVi: pos.descVi,
      positionDescEn: pos.descEn,
      card,
      isReversed,
      isFlipped: false,
    };

    setPickedFanIndices((prev) => [...prev, fanIndex]);
    setDrawn((prev) => {
      const next = [...prev, newCard];
      setDealtCount(next.length);
      return next;
    });
    setSelectedIndex(posIndex);
  };

  const handleAutoCompleteFan = () => {
    if (isBusy) return;
    const remaining = requiredCount - drawn.length;
    if (remaining <= 0) return;
    const availableFan = Array.from({ length: fanDeckPool.length }, (_, i) => i).filter(
      (i) => !pickedFanIndices.includes(i),
    );
    const chosen = availableFan.slice(0, remaining);
    const additions: DrawnTarotCard[] = chosen.map((fanIdx, offset) => {
      const posIndex = drawn.length + offset;
      const pos = spreadConfig.positions[posIndex];
      const card = FULL_TAROT_DECK[fanDeckPool[fanIdx] ?? posIndex];
      return {
        positionIndex: posIndex,
        positionNameVi: pos.nameVi,
        positionNameEn: pos.nameEn,
        positionDescVi: pos.descVi,
        positionDescEn: pos.descEn,
        card,
        isReversed: allowReversed && Math.random() < 0.35,
        isFlipped: false,
      };
    });
    setPickedFanIndices((prev) => [...prev, ...chosen]);
    setDrawn((prev) => {
      const next = [...prev, ...additions];
      setDealtCount(next.length);
      return next;
    });
  };

  const toggleFlip = (idx: number) => {
    if (isBusy) return;
    setDrawn((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, isFlipped: !item.isFlipped } : item)),
    );
    setSelectedIndex(idx);
  };

  const flipAll = () => {
    if (isBusy || drawn.length === 0) return;
    setDrawn((prev) => prev.map((item) => ({ ...item, isFlipped: true })));
  };

  const goldenDawnLinks = useMemo(
    () => (natalChart ? linkTarotToNatalChart(flippedCards, natalChart) : []),
    [flippedCards, natalChart],
  );

  const selectedCard = drawn[selectedIndex] ?? drawn[0] ?? null;

  const deterministicSignature = useMemo(() => {
    const ids = drawn.map((d) => `${d.card.id}:${d.isReversed ? 'R' : 'U'}:${d.isFlipped ? 'F' : 'H'}`).join(',');
    return `tarot|${spreadType}|${ids}|${activeProfile.birthDate}|${intention.trim()}`;
  }, [activeProfile.birthDate, drawn, intention, spreadType]);

  const chartSummary = useMemo(() => {
    if (drawn.length === 0) {
      return [
        `Kiểu trải bài: ${spreadConfig.nameVi} (${requiredCount} lá)`,
        intention ? `Câu hỏi người dùng: ${intention}` : 'Đang chuẩn bị rút bài Tarot 78 lá Rider–Waite–Smith.',
      ].join('\n');
    }
    const cardsText = drawn
      .map(
        (d, idx) =>
          `${idx + 1}. [${d.positionNameVi}] ${d.card.nameVi} (${d.card.nameEn}) — ${
            d.isReversed ? 'Lá Ngược (Reversed)' : 'Lá Xuôi (Upright)'
          } · Chiêm tinh: ${d.card.astrologyCorrespVi} · Nghĩa gốc: ${
            d.isReversed ? d.card.meaningReversedVi : d.card.meaningUprightVi
          }`,
      )
      .join('\n');
    const bridges = goldenDawnLinks.map((l) => `- ${l.bridgeNoteVi}`).join('\n');
    return [
      `Kiểu trải bài: ${spreadConfig.nameVi}`,
      intention ? `Câu hỏi người dùng: ${intention}` : 'Trải bài chiêm nghiệm tổng quan.',
      `Các lá đã rút (78 lá Rider–Waite–Smith):\n${cardsText}`,
      bridges ? `Liên kết chiêm tinh với Bản đồ sao cá nhân:\n${bridges}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }, [drawn, goldenDawnLinks, intention, requiredCount, spreadConfig.nameVi]);

  const suggestedQuestionsVi = useMemo(
    () => [
      'Tổng hợp mạch câu chuyện của toàn bộ trải bài này',
      'Điểm giao thoa giữa trải bài Tarot và Bản đồ sao cá nhân của tôi',
      'Hành động thực tế nhẹ nhàng nhất tôi nên ưu tiên tuần này',
    ],
    [],
  );

  const suggestedQuestionsEn = useMemo(
    () => [
      'Synthesize the narrative arc across all cards in this spread',
      'How do these cards echo my natal chart?',
      'What grounded, practical next step does this spread highlight?',
    ],
    [],
  );

  useRegisterReadingContext(
    useMemo(
      () => ({
        system: 'tarot',
        labelVi: `Tarot · ${SHORT_SPREAD_LABELS[spreadType].vi}${drawn.length > 0 ? ` (${drawn.length}/${requiredCount})` : ''}`,
        labelEn: `Tarot · ${SHORT_SPREAD_LABELS[spreadType].en}${drawn.length > 0 ? ` (${drawn.length}/${requiredCount})` : ''}`,
        school: 'rws_golden_dawn',
        deterministicSignature,
        chartSummary,
        entities: drawn.map((d) => d.card.nameEn),
        suggestedQuestionsVi,
        suggestedQuestionsEn,
      }),
      [
        chartSummary,
        deterministicSignature,
        drawn,
        requiredCount,
        spreadType,
        suggestedQuestionsEn,
        suggestedQuestionsVi,
      ],
    ),
  );

  const handleSaveJournal = async () => {
    if (drawn.length === 0 || isBusy) return;
    const title = `${spreadConfig[lang === 'vi' ? 'nameVi' : 'nameEn']} · ${drawn
      .slice(0, 3)
      .map((d) => (lang === 'vi' ? d.card.nameVi : d.card.nameEn))
      .join(', ')}`;

    const payload = {
      system: 'tarot' as const,
      spreadType,
      title,
      question: intention || null,
      cardsJson: drawn.map((d) => ({
        position: d.positionNameVi,
        cardId: d.card.id,
        nameVi: d.card.nameVi,
        nameEn: d.card.nameEn,
        isReversed: d.isReversed,
      })),
      aiSummary: null,
      reflection: '',
      tags: ['tarot', spreadType],
    };

    if (currentUser) {
      try {
        const res = await authFetch('/api/journals', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          setSavedNotice(
            lang === 'vi' ? 'Đã lưu trải bài vào Nhật ký.' : 'Saved spread to your Journal.',
          );
          return;
        }
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        setSavedNotice(
          errData.error ||
            (lang === 'vi'
              ? 'Không thể lưu vào tài khoản lúc này. Vui lòng thử lại.'
              : 'Unable to save to your account right now. Please try again.'),
        );
      } catch {
        setSavedNotice(
          lang === 'vi'
            ? 'Không thể kết nối máy chủ để lưu Nhật ký.'
            : 'Unable to reach server to save Journal.',
        );
      }
      return;
    }

    try {
      const key = 'minhkinh_guest_journals_v1';
      const existing = JSON.parse(window.localStorage.getItem(key) || '[]') as unknown[];
      existing.unshift({ id: Date.now(), createdAt: new Date().toISOString(), ...payload });
      window.localStorage.setItem(key, JSON.stringify(existing.slice(0, 30)));
      setSavedNotice(
        lang === 'vi'
          ? 'Đã lưu vào Nhật ký trên thiết bị (đăng nhập để đồng bộ tài khoản).'
          : 'Saved to Journal on this device (sign in to sync across devices).',
      );
    } catch {
      setSavedNotice(lang === 'vi' ? 'Không thể lưu lúc này.' : 'Unable to save right now.');
    }
  };

  const renderCardTile = (item: DrawnTarotCard, idx: number, compact = false, crossed = false) => {
    const isDealt = idx < dealtCount;
    const fromBelow = drawMode === 'fan';
    return (
      <motion.div
        key={`${item.card.id}-${idx}`}
        data-spread-slot
        initial={
          reducedMotion
            ? { opacity: 1 }
            : fromBelow
              ? { opacity: 0, y: 64, scale: 0.86, rotate: -5 }
              : { opacity: 0, y: -36, scale: 0.88, rotate: 4 }
        }
        animate={
          isDealt
            ? { opacity: 1, y: 0, scale: 1, rotate: 0 }
            : { opacity: 0, y: fromBelow ? 64 : -36, scale: 0.86, rotate: fromBelow ? -5 : 4 }
        }
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className={`flex flex-col items-center space-y-1.5 ${crossed ? 'relative' : ''} ${
          isDealt ? '' : 'pointer-events-none'
        }`}
      >
        <div
          className={`group relative ${
            compact ? 'w-[120px] sm:w-[132px]' : 'w-[152px] sm:w-[168px] lg:w-[180px]'
          } aspect-[10/17]`}
        >
          <button
            type="button"
            disabled={isBusy}
            onClick={() => toggleFlip(idx)}
            aria-label={`${lang === 'vi' ? 'Lật lá' : 'Flip card'} ${idx + 1}: ${
              lang === 'vi' ? item.positionNameVi : item.positionNameEn
            }`}
            className={`tarot-card-scene w-full h-full cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              selectedIndex === idx ? 'ring-2 ring-accent ring-offset-2 ring-offset-bg' : ''
            }`}
          >
            <div className={`tarot-card-inner ${item.isFlipped ? 'is-flipped' : ''}`}>
              <div className="tarot-card-face rounded-xl overflow-hidden">
                <TarotCardBack />
              </div>
              <div className="tarot-card-face tarot-card-front rounded-xl">
                <TarotCardImage card={item.card} reversed={item.isReversed} />
              </div>
            </div>
          </button>

          {item.isFlipped && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxCard(item);
              }}
              aria-label={lang === 'vi' ? `Phóng to ${item.card.nameVi}` : `Zoom ${item.card.nameEn}`}
              className="absolute bottom-2.5 right-2.5 z-20 p-1.5 rounded-full bg-black/65 text-white backdrop-blur-xs opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-accent hover:text-accent-ink transition-all duration-200 cursor-pointer shadow-md"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className={`text-center space-y-0.5 ${compact ? 'max-w-[132px]' : 'max-w-[180px]'}`}>
          <p className="text-xs font-medium text-ink leading-tight">
            {idx + 1}. {lang === 'vi' ? item.positionNameVi : item.positionNameEn}
          </p>
          <p className="text-[11px] text-muted leading-tight">
            {item.isFlipped
              ? `${lang === 'vi' ? item.card.nameVi : item.card.nameEn} · ${
                  item.isReversed
                    ? lang === 'vi'
                      ? 'Ngược'
                      : 'Rev'
                    : lang === 'vi'
                      ? 'Xuôi'
                      : 'Up'
                }`
              : lang === 'vi'
                ? 'Nhấp để lật lá'
                : 'Click to flip'}
          </p>
        </div>
      </motion.div>
    );
  };

  const renderEmptySlot = (posIndex: number) => {
    const pos = spreadConfig.positions[posIndex];
    return (
      <div
        key={`empty-${posIndex}`}
        data-spread-slot
        className="flex flex-col items-center space-y-1.5"
      >
        <div className="w-[152px] sm:w-[168px] lg:w-[180px] aspect-[10/17] rounded-xl border border-dashed border-hairline bg-surface/65 flex flex-col items-center justify-center p-4 text-center shadow-xs">
          <span className="text-xs font-heading font-semibold text-accent mb-1">{posIndex + 1}</span>
          <p className="text-[11px] text-muted leading-snug">
            {lang === 'vi' ? pos.nameVi : pos.nameEn}
          </p>
        </div>
        <div className="text-center space-y-0.5 max-w-[180px]">
          <p className="text-xs font-medium text-ink/80 leading-tight">
            {posIndex + 1}. {lang === 'vi' ? pos.nameVi : pos.nameEn}
          </p>
          <p className="text-[11px] text-muted leading-tight">
            {lang === 'vi' ? 'Chọn lá từ quạt bên dưới' : 'Pick from fan below'}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className={`space-y-3 ${drawMode === 'fan' ? 'pb-64' : 'pb-6'}`}>
      {/* Row 1: Compact Inline Title + Sliding Spread Pills + Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-heading text-xl sm:text-2xl font-semibold text-ink tracking-tight">
            {lang === 'vi' ? 'Trải Bài Tarot' : 'Tarot Spread'}
          </h1>
          <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-lg border border-hairline bg-surface">
            {(Object.keys(TAROT_SPREADS) as TarotSpreadType[]).map((key) => {
              const active = key === spreadType;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleDrawNew(key)}
                  className={`relative px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer disabled:opacity-50 ${
                    active ? 'text-accent-ink' : 'text-ink hover:text-accent'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="tarot-spread-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-accent"
                    />
                  )}
                  <span className="relative z-10">
                    {lang === 'vi' ? SHORT_SPREAD_LABELS[key].vi : SHORT_SPREAD_LABELS[key].en}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="inline-flex rounded-lg border border-hairline bg-surface p-0.5 text-xs">
          {(
            [
              { key: 'fan', labelVi: 'Xòe quạt', labelEn: 'Fan', Icon: Hand },
              { key: 'random', labelVi: 'Ngẫu nhiên', labelEn: 'Random', Icon: Shuffle },
            ] as const
          ).map(({ key, labelVi, labelEn, Icon }) => {
            const active = drawMode === key;
            return (
              <button
                key={key}
                type="button"
                disabled={isBusy}
                onClick={() => handleSwitchDrawMode(key)}
                className={`relative px-2.5 py-1 rounded-md font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors ${
                  active ? 'text-accent-ink' : 'text-muted hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="tarot-mode-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-accent"
                  />
                )}
                <Icon className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">{lang === 'vi' ? labelVi : labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 2: Ultra-Compact Action Strip */}
      <section className="p-2.5 rounded-lg border border-hairline bg-surface flex flex-col lg:flex-row gap-2.5 items-stretch lg:items-center">
        <input
          type="text"
          value={intention}
          onChange={(e) => setIntention(e.target.value)}
          placeholder={
            lang === 'vi'
              ? 'Nhập tâm niệm hoặc câu hỏi trước khi xáo bài...'
              : 'Set your contemplative question before shuffling...'
          }
          className="flex-1 min-w-0 px-3 py-1.5 text-sm rounded-md bg-bg border border-hairline text-ink placeholder:text-muted focus:outline-none focus:border-accent"
        />

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <ToggleSwitch
            checked={allowReversed}
            onChange={setAllowReversed}
            label={lang === 'vi' ? 'Lá Ngược' : 'Reversed'}
            disabled={isBusy}
          />

          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleDrawNew(spreadType)}
            className="px-3 py-1.5 text-xs font-medium rounded-md bg-accent text-accent-ink hover:opacity-90 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? 'Xáo & Rút' : 'Shuffle & Draw'}</span>
          </button>

          <button
            type="button"
            onClick={flipAll}
            disabled={isBusy || drawn.length === 0}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-hairline bg-bg hover:bg-surface-elevated disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? 'Lật tất cả' : 'Reveal All'}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveJournal}
            disabled={isBusy || drawn.length === 0}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-hairline bg-bg hover:bg-surface-elevated disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            {savedNotice ? <Check className="w-3.5 h-3.5 text-accent" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
            <span>{lang === 'vi' ? 'Lưu' : 'Save'}</span>
          </button>
        </div>
      </section>

      {savedNotice && <p className="text-xs text-accent px-1">{savedNotice}</p>}

      {/* Random Draw Mode: Interactive 3D Deck Stack with Spring Riffle */}
      {drawMode === 'random' && (
        <section
          aria-label={lang === 'vi' ? 'Chồng bài Tarot 3D' : '3D Tarot Deck Stack'}
          className="flex flex-col items-center justify-center py-2 space-y-2.5"
        >
          <button
            type="button"
            disabled={isBusy}
            onClick={() => runRandomShuffleAndDeal(spreadType)}
            aria-label={lang === 'vi' ? 'Nhấn chồng bài để xáo và rút' : 'Click deck to shuffle and draw'}
            className="group relative w-[92px] sm:w-[104px] aspect-[10/17] cursor-pointer disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-xl"
          >
            {DECK_LAYERS.map((layer) => {
              const offset = layer * 1.8;
              const isTop = layer === DECK_LAYERS.length - 1;
              const isLeftHalf = layer < 3;

              return (
                <motion.div
                  key={layer}
                  initial={false}
                  animate={
                    shufflePhase === 'shuffling' && !reducedMotion
                      ? {
                          x: isLeftHalf
                            ? [offset, offset - 46, offset - 12, offset - 34, offset]
                            : [offset, offset + 46, offset + 12, offset + 34, offset],
                          y: isLeftHalf
                            ? [-offset, -offset - 8, -offset - 2, -offset - 5, -offset]
                            : [-offset, -offset + 6, -offset + 2, -offset + 4, -offset],
                          rotate: isLeftHalf ? [0, -9, -2, -6, 0] : [0, 9, 2, 6, 0],
                        }
                      : {
                          x: offset,
                          y: -offset,
                          rotate: 0,
                        }
                  }
                  transition={
                    shufflePhase === 'shuffling'
                      ? { duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: layer * 0.02 }
                      : { type: 'spring', stiffness: 320, damping: 26 }
                  }
                  style={{ zIndex: layer + 1 }}
                  className={`absolute inset-0 rounded-xl will-change-transform ${
                    isTop
                      ? 'shadow-2xl group-hover:-translate-y-1 group-hover:ring-2 group-hover:ring-accent/80 transition-shadow'
                      : 'shadow-md opacity-95'
                  }`}
                >
                  <TarotCardBack />
                </motion.div>
              );
            })}

            <AnimatePresence>
              {shufflePhase === 'shuffling' && (
                <motion.div
                  key="deck-sheen"
                  aria-hidden="true"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: [0, 0.9, 0], scale: [0.92, 1.08, 1.14] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                  className="pointer-events-none absolute -inset-3 z-20 rounded-2xl bg-radial from-accent/40 via-accent/10 to-transparent"
                />
              )}
            </AnimatePresence>
          </button>

          <p className="text-xs font-medium text-muted">
            {shufflePhase === 'shuffling'
              ? lang === 'vi'
                ? 'Đang xáo bài và tụ ý niệm...'
                : 'Shuffling deck & focusing intention...'
              : shufflePhase === 'dealing'
                ? lang === 'vi'
                  ? 'Đang chia bài vào sơ đồ...'
                  : 'Dealing cards into spread...'
                : lang === 'vi'
                  ? 'Nhấn chồng bài để xáo & rút'
                  : 'Click deck to shuffle & draw'}
          </p>
        </section>
      )}

      {/* Spread Table */}
      <section aria-label={lang === 'vi' ? 'Bàn trải bài Tarot' : 'Tarot Card Table'} className="pt-1">
        {spreadType === 'celtic_cross' && drawn.length === 10 ? (
          <div className="rounded-xl border border-hairline bg-surface/60 p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left: Authentic 6-card Cross (Card #2 rotated 90° across Card #1) */}
            <div className="lg:col-span-8 grid grid-cols-3 gap-4 items-center justify-items-center">
              <div />
              <div>{renderCardTile(drawn[4], 4, true)}</div>
              <div />

              <div>{renderCardTile(drawn[3], 3, true)}</div>

              <div className="relative flex flex-col items-center py-6 px-4">
                <div className="relative w-[120px] sm:w-[132px]">
                  {renderCardTile(drawn[0], 0, true, true)}
                  <motion.div
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.86 }}
                    animate={1 < dealtCount ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.86 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                    className={`group absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-[108px] sm:w-[118px] rotate-90 z-10 shadow-2xl ${
                      1 < dealtCount ? '' : 'pointer-events-none'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => toggleFlip(1)}
                      aria-label={`${lang === 'vi' ? 'Lật lá cắt ngang' : 'Flip crossing card'} 2: ${
                        lang === 'vi' ? drawn[1].positionNameVi : drawn[1].positionNameEn
                      }`}
                      className={`tarot-card-scene w-full aspect-[10/17] cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        selectedIndex === 1 ? 'ring-2 ring-accent ring-offset-2 ring-offset-bg' : ''
                      }`}
                    >
                      <div className={`tarot-card-inner ${drawn[1].isFlipped ? 'is-flipped' : ''}`}>
                        <div className="tarot-card-face rounded-xl overflow-hidden">
                          <TarotCardBack />
                        </div>
                        <div className="tarot-card-face tarot-card-front rounded-xl">
                          <TarotCardImage card={drawn[1].card} reversed={drawn[1].isReversed} />
                        </div>
                      </div>
                    </button>

                    {drawn[1].isFlipped && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLightboxCard(drawn[1]);
                        }}
                        aria-label={
                          lang === 'vi'
                            ? `Phóng to ${drawn[1].card.nameVi}`
                            : `Zoom ${drawn[1].card.nameEn}`
                        }
                        className="absolute bottom-2.5 right-2.5 z-20 p-1.5 rounded-full bg-black/65 text-white backdrop-blur-xs opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-accent hover:text-accent-ink transition-all duration-200 cursor-pointer"
                      >
                        <Maximize2 className="w-3 h-3" />
                      </button>
                    )}
                  </motion.div>
                </div>
                <div className="mt-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIndex(1);
                      if (drawn[1].isFlipped) setLightboxCard(drawn[1]);
                    }}
                    className="text-[10.5px] text-accent underline underline-offset-2 cursor-pointer"
                  >
                    2. {lang === 'vi' ? drawn[1].positionNameVi : drawn[1].positionNameEn}
                    {drawn[1].isFlipped ? ` · ${lang === 'vi' ? drawn[1].card.nameVi : drawn[1].card.nameEn}` : ''}
                  </button>
                </div>
              </div>

              <div>{renderCardTile(drawn[5], 5, true)}</div>

              <div />
              <div>{renderCardTile(drawn[2], 2, true)}</div>
              <div />
            </div>

            {/* Right: Vertical 4-card Staff (10 top -> 7 bottom) */}
            <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-4 justify-items-center border-t lg:border-t-0 lg:border-l border-hairline pt-6 lg:pt-0 lg:pl-6">
              {[9, 8, 7, 6].map((idx) => renderCardTile(drawn[idx], idx, true))}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap justify-center gap-5 lg:gap-7">
            {Array.from({ length: requiredCount }, (_, idx) => {
              const item = drawn[idx];
              if (item) return renderCardTile(item, idx);
              return renderEmptySlot(idx);
            })}
          </div>
        )}
      </section>

      {selectedCard && selectedCard.isFlipped && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
          <div className="lg:col-span-7 rounded-lg border border-hairline bg-surface p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-hairline">
              <div>
                <p className="text-xs text-accent font-medium">
                  {lang === 'vi' ? selectedCard.positionNameVi : selectedCard.positionNameEn} ·{' '}
                  {selectedCard.isReversed
                    ? lang === 'vi'
                      ? 'Lá Ngược'
                      : 'Reversed'
                    : lang === 'vi'
                      ? 'Lá Xuôi'
                      : 'Upright'}
                </p>
                <h2 className="font-heading text-2xl font-semibold text-ink mt-0.5">
                  {lang === 'vi' ? selectedCard.card.nameVi : selectedCard.card.nameEn}
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right text-xs text-muted">
                  <p>{lang === 'vi' ? selectedCard.card.elementVi : selectedCard.card.elementEn}</p>
                  <p className="text-accent-secondary">
                    {lang === 'vi' ? selectedCard.card.astrologyCorrespVi : selectedCard.card.astrologyCorrespEn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxCard(selectedCard)}
                  className="px-2.5 py-1.5 text-xs rounded-md border border-hairline bg-bg hover:border-accent inline-flex items-center gap-1 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>{lang === 'vi' ? 'Phóng to' : 'Inspect'}</span>
                </button>
              </div>
            </div>

            <p className="text-sm text-ink leading-relaxed">
              {selectedCard.isReversed
                ? lang === 'vi'
                  ? selectedCard.card.meaningReversedVi
                  : selectedCard.card.meaningReversedEn
                : lang === 'vi'
                  ? selectedCard.card.meaningUprightVi
                  : selectedCard.card.meaningUprightEn}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
              <div className="rounded-md bg-bg border border-hairline p-3 space-y-1">
                <p className="font-medium text-accent">{lang === 'vi' ? 'Tình cảm' : 'Relationships'}</p>
                <p className="text-muted leading-relaxed">
                  {lang === 'vi' ? selectedCard.card.loveVi : selectedCard.card.loveEn}
                </p>
              </div>
              <div className="rounded-md bg-bg border border-hairline p-3 space-y-1">
                <p className="font-medium text-accent">{lang === 'vi' ? 'Sự nghiệp' : 'Career'}</p>
                <p className="text-muted leading-relaxed">
                  {lang === 'vi' ? selectedCard.card.careerVi : selectedCard.card.careerEn}
                </p>
              </div>
              <div className="rounded-md bg-bg border border-hairline p-3 space-y-1">
                <p className="font-medium text-accent">{lang === 'vi' ? 'Nội tâm' : 'Inner Craft'}</p>
                <p className="text-muted leading-relaxed">
                  {lang === 'vi' ? selectedCard.card.spiritVi : selectedCard.card.spiritEn}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-lg border border-hairline bg-surface p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" />
              <h2 className="font-heading text-lg font-semibold text-ink">
                {lang === 'vi' ? 'Liên Kết Chiêm Tinh × Bản Đồ Sao' : 'Astrological × Natal Chart Bridge'}
              </h2>
            </div>
            <p className="text-xs text-muted">
              {lang === 'vi'
                ? 'Đối chiếu hành tinh/cung Hoàng đạo của lá bài rút được với vị trí hành tinh gốc trên Bản đồ sao của bạn.'
                : 'Maps each drawn card’s astrological correspondence directly onto planets and houses in your natal chart.'}
            </p>
            <ul className="space-y-2 text-xs pt-1">
              {goldenDawnLinks.map((link) => (
                <li key={link.cardId} className="rounded-md bg-bg border border-hairline p-3 space-y-1">
                  <p className="font-medium text-accent">
                    {lang === 'vi' ? link.cardNameVi : link.cardNameEn} ·{' '}
                    {lang === 'vi' ? link.correspVi : link.correspEn}
                  </p>
                  <p className="text-ink leading-relaxed">
                    {lang === 'vi' ? link.bridgeNoteVi : link.bridgeNoteEn}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {drawn.length > 0 && !selectedCard?.isFlipped && shufflePhase === 'ready' && (
        <div className="rounded-lg border border-hairline bg-surface px-4 py-3 flex items-center justify-between gap-4 text-xs text-muted">
          <div className="flex items-center gap-2">
            <RotateCw className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>
              {lang === 'vi'
                ? 'Nhấp vào từng lá bài trên bàn để lật xem họa bản Rider–Waite–Smith và liên kết chiêm tinh, hoặc bấm "Lật tất cả".'
                : 'Click any card above to reveal its Rider–Waite–Smith artwork and astrological resonance, or click Reveal All.'}
            </span>
          </div>
        </div>
      )}

      {/* Compact IDE Assistant Trigger Bar */}
      {drawn.length > 0 && (
        <section className="rounded-lg border border-hairline bg-surface px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="w-4 h-4 text-accent shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink truncate">
                {lang === 'vi' ? 'Luận giải sâu với Trợ lý Minh Kính' : 'Deepen this spread with Minh Kinh Assistant'}
              </p>
              <p className="text-xs text-muted truncate">
                {lang === 'vi'
                  ? 'Kết nối trực tiếp trải bài Tarot này cùng các lá số bạn đã mở.'
                  : 'Cross-reference this Tarot spread with your other open charts.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(lang === 'vi' ? suggestedQuestionsVi : suggestedQuestionsEn).slice(0, 2).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => askAssistant(q, 'tarot')}
                className="px-2.5 py-1 text-xs rounded-full border border-hairline bg-bg text-muted hover:text-ink hover:border-accent/60 transition-colors cursor-pointer truncate max-w-[240px]"
              >
                {q}
              </button>
            ))}
            <button
              type="button"
              onClick={() => askAssistant(undefined, 'tarot')}
              className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-accent text-accent-ink hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Hỏi Trợ lý về trải bài này' : 'Ask Assistant about this spread'}</span>
            </button>
          </div>
        </section>
      )}

      {/* Fan Spread Mode: Fixed Bottom 24-Card Dock */}
      {drawMode === 'fan' && (
        <TarotFanPicker
          lang={lang}
          requiredCount={requiredCount}
          pickedFanIndices={pickedFanIndices}
          isShuffling={shufflePhase === 'shuffling'}
          onPickFanIndex={handlePickFanCard}
          onReshuffleFan={() => runFanShuffle(spreadType)}
          onAutoComplete={handleAutoCompleteFan}
        />
      )}

      <TarotLightboxModal
        drawnCard={lightboxCard}
        lang={lang}
        onClose={() => setLightboxCard(null)}
      />
    </div>
  );
}
