'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, EyeOff, FileCode, Moon, Sparkles, X } from 'lucide-react';
import { useAppContext } from './AppContext.tsx';
import { calculateWesternChart, resolveAngularCollisions, ZODIAC_SIGNS } from '../engines/western.ts';
import { ASTRO_GLYPHS, getZodiacGlyphKey } from '../utils/astro-glyphs.ts';
import { buildKerykeionSheetSvg, type KerykeionTheme } from '../utils/kerykeion-sheet-svg.ts';
import { downloadSvgString, exportSvgStringAsPng } from '../utils/export-png.ts';
import { AstroGlyph } from './western/AstroGlyph.tsx';
import { AspectMatrixGrid, type WesternSelection } from './western/AspectMatrixGrid.tsx';
import { ToggleSwitch } from './ui/ToggleSwitch.tsx';
import { FilterChip } from './ui/FilterChip.tsx';
import { SelectField } from './ui/SelectField.tsx';
import { useAssistant, useRegisterReadingContext } from './AssistantContext.tsx';
import type { HouseSystem, WesternAspect, WesternPlanet } from '../engines/types.ts';

type RightTabKey = 'planets' | 'aspects' | 'houses';

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 180) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeSectorPath(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  startDeg: number,
  endDeg: number,
): string {
  const p1 = polar(cx, cy, rOuter, startDeg);
  const p2 = polar(cx, cy, rOuter, endDeg);
  const p3 = polar(cx, cy, rInner, endDeg);
  const p4 = polar(cx, cy, rInner, startDeg);
  return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${rOuter} ${rOuter} 0 0 0 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)} A ${rInner} ${rInner} 0 0 1 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)} Z`;
}

const ELEMENT_FILL_DARK: Record<'Fire' | 'Earth' | 'Air' | 'Water', string> = {
  Fire: 'rgba(224, 96, 72, 0.14)',
  Earth: 'rgba(84, 178, 122, 0.14)',
  Air: 'rgba(98, 162, 236, 0.14)',
  Water: 'rgba(154, 126, 236, 0.14)',
};

const ELEMENT_STROKE_DARK: Record<'Fire' | 'Earth' | 'Air' | 'Water', string> = {
  Fire: '#F0836E',
  Earth: '#72CD93',
  Air: '#82B9F6',
  Water: '#B59FF5',
};

const ELEMENT_FILL_LIGHT: Record<'Fire' | 'Earth' | 'Air' | 'Water', string> = {
  Fire: 'rgba(214, 72, 52, 0.12)',
  Earth: 'rgba(34, 138, 82, 0.12)',
  Air: 'rgba(43, 108, 204, 0.12)',
  Water: 'rgba(114, 78, 204, 0.12)',
};

const ELEMENT_STROKE_LIGHT: Record<'Fire' | 'Earth' | 'Air' | 'Water', string> = {
  Fire: '#C43B28',
  Earth: '#1D7A46',
  Air: '#2258B0',
  Water: '#6640BE',
};

const PLANET_INTERPRETATION_VI: Record<string, string> = {
  sun: 'Bản ngã cốt lõi, ý chí sống và hướng phát triển bản sắc cá nhân.',
  moon: 'Nhịp cảm xúc bản năng, nhu cầu an toàn và thế giới nội tâm.',
  mercury: 'Tư duy phân tích, cách tiếp nhận thông tin và phong cách giao tiếp.',
  venus: 'Gu thẩm mỹ, cách yêu thương, gắn kết và giá trị cá nhân.',
  mars: 'Động lực hành động, bản lĩnh đối diện thử thách và năng lượng theo đuổi mục tiêu.',
  jupiter: 'Khả năng mở rộng tầm nhìn, niềm tin, triết lý sống và vận hội phát triển.',
  saturn: 'Kỷ luật, trách nhiệm, giới hạn thực tế và thành tựu bền vững theo thời gian.',
  uranus: 'Tinh thần độc lập, tư duy đột phá và nhu cầu tự do đổi mới.',
  neptune: 'Trực giác, trí tưởng tượng, cảm thụ nghệ thuật và chiều sâu tâm linh.',
  pluto: 'Sức mạnh chuyển hóa sâu sắc, khả năng tái sinh và nội lực bền bỉ.',
  north_node: 'Hướng tiến hóa tâm thức và những bài học cần chủ động mở rộng.',
  chiron: 'Vùng nhạy cảm nội tâm và khả năng thấu hiểu, chữa lành cho người khác.',
};

const PLANET_INTERPRETATION_EN: Record<string, string> = {
  sun: 'Core identity, conscious willpower, and the central direction of self-expression.',
  moon: 'Instinctive emotional rhythm, sense of safety, and inner nourishment.',
  mercury: 'Analytical thinking, learning style, and how ideas are communicated.',
  venus: 'Aesthetic sensibility, relational harmony, affection, and personal values.',
  mars: 'Drive to act, courage under pressure, and how energy is directed.',
  jupiter: 'Expansion of perspective, optimism, wisdom, and avenues of growth.',
  saturn: 'Discipline, structure, long-term responsibility, and enduring mastery.',
  uranus: 'Originality, independence, and the impulse toward liberating change.',
  neptune: 'Intuition, imagination, artistic sensitivity, and spiritual depth.',
  pluto: 'Deep transformation, resilience, and regenerative inner power.',
  north_node: 'Evolutionary growth direction and unfamiliar strengths to cultivate.',
  chiron: 'Inner vulnerability that matures into empathy and mentoring wisdom.',
};

const ASPECT_INTERPRETATION_VI: Record<WesternAspect['type'], string> = {
  conjunction: 'Góc Trùng tụ (0°): Hai năng lượng hòa làm một, khuếch đại mạnh mẽ chủ đề chung.',
  trine: 'Góc Tam hợp (120°): Dòng chảy hài hòa, thuận lợi tự nhiên và dễ phát huy tài năng.',
  sextile: 'Góc Lục hợp (60°): Cơ hội hợp tác tích cực, nở rộ khi chủ động nắm bắt.',
  square: 'Góc Vuông (90°): Lực căng thúc đẩy hành động, rèn luyện bản lĩnh qua thử thách.',
  opposition: 'Góc Đối đỉnh (180°): Thế cân bằng hai cực, đòi hỏi sự điều hòa giữa bản thân và ngoại cảnh.',
  semisextile: 'Góc Bán lục hợp (30°): Điều chỉnh tinh tế giữa hai sắc thái năng lượng kề nhau.',
  quincunx: 'Góc Bất đồng (150°): Cần sự linh hoạt thích nghi để kết nối hai nhu cầu khác biệt.',
};

const ASPECT_INTERPRETATION_EN: Record<WesternAspect['type'], string> = {
  conjunction: 'Conjunction (0°): Two planetary drives fuse together, amplifying a shared theme.',
  trine: 'Trine (120°): Effortless harmony, natural flow, and supportive talent.',
  sextile: 'Sextile (60°): Constructive opportunity that rewards intentional initiative.',
  square: 'Square (90°): Dynamic friction that catalyzes action, growth, and resilience.',
  opposition: 'Opposition (180°): Polarized tension calling for awareness and conscious balance.',
  semisextile: 'Semisextile (30°): Subtle adjustment between adjacent modes of expression.',
  quincunx: 'Quincunx (150°): Creative recalibration between two distinct life needs.',
};

function InlineSvgGlyph({
  glyphKey,
  cx,
  cy,
  size,
  color,
  strokeWidth = 1.9,
}: {
  glyphKey: string;
  cx: number;
  cy: number;
  size: number;
  color: string;
  strokeWidth?: number;
}) {
  const def = ASTRO_GLYPHS[glyphKey];
  if (!def) return null;
  const scale = size / 24;
  const tx = cx - size / 2;
  const ty = cy - size / 2;
  return (
    <g transform={`translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale.toFixed(4)})`}>
      {def.paths.map((d, idx) => (
        <path
          key={idx}
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {(def.dots ?? []).map((dot, idx) => (
        <circle key={`d-${idx}`} cx={dot.cx} cy={dot.cy} r={dot.r} fill={color} />
      ))}
    </g>
  );
}

export function WesternChartView() {
  const { lang, activeProfile, colorScheme } = useAppContext();
  const { askAssistant } = useAssistant();
  const isLight = colorScheme === 'light';

  const elementFill = isLight ? ELEMENT_FILL_LIGHT : ELEMENT_FILL_DARK;
  const elementStroke = isLight ? ELEMENT_STROKE_LIGHT : ELEMENT_STROKE_DARK;
  const wheelPalette = isLight
    ? {
        outerBg: '#F7F9FD',
        innerBg: '#FFFFFF',
        outerRing: '#B7C2D9',
        sectorStroke: '#C7D1E4',
        tickStroke: '#7382A3',
        innerRing: '#A6B5D1',
        aspectRing: '#C2CCE0',
        angleLine: '#9E6F16',
        houseLine: '#C7D1E4',
        houseNum: '#4E5D7E',
        angleText: '#9E6F16',
        textHalo: '#F7F9FD',
        badgeBg: '#FFFFFF',
        badgeActiveBg: '#EEF2FB',
        degText: '#121A35',
        chordHarm: '#1B854E',
        chordChal: '#CC3832',
        chordNeut: '#A67414',
        transitBg: '#EBF6F2',
        transitStroke: '#0F766E',
      }
    : {
        outerBg: '#0E152B',
        innerBg: '#0B1124',
        outerRing: '#2D3B5E',
        sectorStroke: '#2B395B',
        tickStroke: '#68789B',
        innerRing: '#36466D',
        aspectRing: '#283556',
        angleLine: '#E4B85E',
        houseLine: '#2D3C60',
        houseNum: '#7C8CB0',
        angleText: '#E4B85E',
        textHalo: '#0E152B',
        badgeBg: '#0E152B',
        badgeActiveBg: '#19264A',
        degText: '#E9E6DA',
        chordHarm: '#4DC484',
        chordChal: '#EE6B64',
        chordNeut: '#E4B85E',
        transitBg: '#172447',
        transitStroke: '#74D1B8',
      };

  const [houseSystem, setHouseSystem] = useState<HouseSystem>('placidus');
  const [exportTheme, setExportTheme] = useState<KerykeionTheme>('classic');
  const [anonymizeExport, setAnonymizeExport] = useState(false);
  const [showTransits, setShowTransits] = useState(false);
  const [rightTab, setRightTab] = useState<RightTabKey>('planets');

  const [selectedState, setSelectedState] = useState<WesternSelection>(null);
  const [hoveredState, setHoveredState] = useState<WesternSelection>(null);

  const activeState = hoveredState ?? selectedState;

  const chart = useMemo(
    () => calculateWesternChart(activeProfile, houseSystem),
    [activeProfile, houseSystem],
  );

  // Expanded viewBox (568x568) provides 56px safety margin on all 4 sides beyond rOuter=228
  // so ASC, DSC, MC, IC and optional transit markers never clip.
  const viewSize = 568;
  const cx = 284;
  const cy = 284;
  const rOuter = 228;
  const rZodiacInner = 192;
  const rHouseInner = 122;
  const rAspect = 114;
  const rPlanet = 166;
  const rDegree = 142;

  const ascOffset = chart.ascendant ?? 0;
  const toWheelAngle = (lon: number) => (((ascOffset - lon) % 360) + 360) % 360;

  const resolvedAngles = useMemo(() => {
    const raw = chart.planets.map((p) => ({
      id: p.id,
      angle: (((ascOffset - p.longitude) % 360) + 360) % 360,
    }));
    return resolveAngularCollisions(raw, 13.5);
  }, [chart.planets, ascOffset]);

  const planetByName = useMemo(
    () => new Map(chart.planets.map((p) => [p.nameEn, p])),
    [chart.planets],
  );

  const planetById = useMemo(
    () => new Map(chart.planets.map((p) => [p.id, p])),
    [chart.planets],
  );

  const majorAspects = useMemo(
    () =>
      chart.aspects.filter((a) =>
        ['conjunction', 'opposition', 'trine', 'square', 'sextile'].includes(a.type),
      ),
    [chart.aspects],
  );

  const notableAspects = useMemo(
    () => [...majorAspects].sort((a, b) => a.orb - b.orb).slice(0, 7),
    [majorAspects],
  );

  const suggestedQuestionsVi = useMemo(
    () => [
      'Phân tích bộ ba Big Three (Mặt Trời – Mặt Trăng – Cung Mọc) và sự cân bằng 4 Nguyên tố.',
      'Các góc chiếu mạnh nhất trên bản đồ sao này nói gì về động lực nội tâm và sự nghiệp?',
      'Pha Mặt Trăng lúc sinh và các hành tinh nghịch hành (Rx) ảnh hưởng thế nào đến nhịp phát triển?',
    ],
    [],
  );

  const suggestedQuestionsEn = useMemo(
    () => [
      'Analyze my Big Three (Sun, Moon, Ascendant) alongside the four-element balance.',
      'What do the tightest major aspects reveal about career direction and inner tension?',
      'How do my natal lunar phase and retrograde planets shape my personal growth rhythm?',
    ],
    [],
  );

  const selectedFocus = useMemo(() => {
    if (!selectedState) return '';
    if (selectedState.type === 'planet') {
      const pl = planetById.get(selectedState.planetId);
      if (!pl) return '';
      const h =
        chart.effectiveHouseSystem === 'placidus' ? pl.housePlacidus : pl.houseWholeSign;
      return ` Selected Focus: ${pl.nameEn} in ${pl.signEn} ${pl.formattedDegree}${h ? ` (House ${h})` : ''}${pl.retrograde ? ' Rx' : ''}.`;
    }
    const asp = chart.aspects.find((a) => {
      const idA = planetByName.get(a.planetA)?.id ?? a.planetA;
      const idB = planetByName.get(a.planetB)?.id ?? a.planetB;
      return (
        (idA === selectedState.p1 && idB === selectedState.p2) ||
        (idA === selectedState.p2 && idB === selectedState.p1)
      );
    });
    if (!asp) return '';
    return ` Selected Focus: ${asp.planetA} ${asp.nameEn} ${asp.planetB} (orb ${asp.orb.toFixed(2)}°).`;
  }, [selectedState, planetById, planetByName, chart.aspects, chart.effectiveHouseSystem]);

  const deterministicSignature = `${activeProfile.birthDate}-${activeProfile.birthTime ?? 'unknown'}-${activeProfile.latitude}-${activeProfile.longitude}-${chart.effectiveHouseSystem}-${selectedState ? (selectedState.type === 'planet' ? selectedState.planetId : `${selectedState.p1}-${selectedState.p2}`) : 'all'}`;

  const chartSummary = useMemo(() => {
    const bigThree = [
      `Sun: ${chart.planets[0]?.signEn} ${chart.planets[0]?.formattedDegree}`,
      `Moon: ${chart.planets[1]?.signEn} ${chart.planets[1]?.formattedDegree}`,
      chart.ascendantSignEn ? `ASC: ${chart.ascendantSignEn}` : 'ASC: hidden (unknown time)',
    ].join(' | ');
    const elemLine = chart.elementsDistribution.map((e) => `${e.key} ${e.percentage}%`).join(', ');
    const aspLine = majorAspects
      .slice(0, 8)
      .map((a) => `${a.planetA} ${a.nameEn} ${a.planetB} (orb ${a.orb}°)`)
      .join('; ');
    return `Big Three: ${bigThree}. House System: ${chart.effectiveHouseSystem}. Lunar Phase: ${chart.lunarPhase.nameEn} (${chart.lunarPhase.illuminationPct}%). Elements: ${elemLine}. Top Aspects: ${aspLine}.${selectedFocus}`;
  }, [chart, majorAspects, selectedFocus]);

  const ragEntities = useMemo(() => {
    const set = new Set<string>();
    for (const p of chart.planets.slice(0, 7)) {
      set.add(p.nameEn);
      set.add(p.signEn);
    }
    if (chart.ascendantSignEn) set.add(chart.ascendantSignEn);
    return Array.from(set);
  }, [chart]);

  useRegisterReadingContext({
    system: 'western',
    labelVi: 'Bản Đồ Sao',
    labelEn: 'Natal Chart',
    school: chart.effectiveHouseSystem,
    deterministicSignature,
    chartSummary,
    entities: ragEntities,
    suggestedQuestionsVi,
    suggestedQuestionsEn,
  });

  const handleExportPng = async (scale: 2 | 3) => {
    const sheet = buildKerykeionSheetSvg({
      chart,
      lang,
      theme: exportTheme,
      anonymized: anonymizeExport,
    });
    await exportSvgStringAsPng(
      sheet.svg,
      `minh-kinh-natal-${exportTheme}-${activeProfile.birthDate}`,
      sheet.width,
      sheet.height,
      scale,
      sheet.bgColor,
    );
  };

  const handleExportVector = () => {
    const sheet = buildKerykeionSheetSvg({
      chart,
      lang,
      theme: exportTheme,
      anonymized: anonymizeExport,
    });
    downloadSvgString(sheet.svg, `minh-kinh-natal-${exportTheme}-${activeProfile.birthDate}.svg`);
  };

  const toggleSelectPlanet = (planetId: string) => {
    setSelectedState((prev) =>
      prev?.type === 'planet' && prev.planetId === planetId
        ? null
        : { type: 'planet', planetId },
    );
  };

  const toggleSelectAspect = (p1: string, p2: string, aspectType: string) => {
    setSelectedState((prev) =>
      prev?.type === 'aspect' &&
      ((prev.p1 === p1 && prev.p2 === p2) || (prev.p1 === p2 && prev.p2 === p1))
        ? null
        : { type: 'aspect', p1, p2, aspectType },
    );
  };

  const isPlanetActive = (planetId: string) => {
    if (!activeState) return false;
    if (activeState.type === 'planet') return activeState.planetId === planetId;
    return activeState.p1 === planetId || activeState.p2 === planetId;
  };

  const isAspectHighlighted = (p1Id: string, p2Id: string) => {
    if (!activeState) return false;
    if (activeState.type === 'planet') {
      return activeState.planetId === p1Id || activeState.planetId === p2Id;
    }
    return (
      (activeState.p1 === p1Id && activeState.p2 === p2Id) ||
      (activeState.p1 === p2Id && activeState.p2 === p1Id)
    );
  };

  // Resolve inspected planet or aspect for the Active Inspector Bar
  const inspectedPlanet: WesternPlanet | null = useMemo(() => {
    if (activeState?.type !== 'planet') return null;
    return planetById.get(activeState.planetId) ?? null;
  }, [activeState, planetById]);

  const inspectedAspect: WesternAspect | null = useMemo(() => {
    if (activeState?.type !== 'aspect') return null;
    return (
      chart.aspects.find((a) => {
        const idA = planetByName.get(a.planetA)?.id ?? a.planetA;
        const idB = planetByName.get(a.planetB)?.id ?? a.planetB;
        return (
          (idA === activeState.p1 && idB === activeState.p2) ||
          (idA === activeState.p2 && idB === activeState.p1)
        );
      }) ?? null
    );
  }, [activeState, chart.aspects, planetByName]);

  const natureBadgeStyle = (nature: WesternAspect['nature']) => {
    if (nature === 'harmonious') {
      return isLight
        ? 'bg-[#2D6A56]/10 text-[#2D6A56] border-[#2D6A56]/25'
        : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    }
    if (nature === 'challenging') {
      return isLight
        ? 'bg-[#9A4242]/10 text-[#9A4242] border-[#9A4242]/25'
        : 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    }
    return isLight
      ? 'bg-[#9A6324]/10 text-[#9A6324] border-[#9A6324]/25'
      : 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  };

  const natureLabel = (nature: WesternAspect['nature']) => {
    if (lang === 'vi') {
      if (nature === 'harmonious') return 'Hài hòa';
      if (nature === 'challenging') return 'Thử thách';
      return 'Trung tính';
    }
    if (nature === 'harmonious') return 'Harmonious';
    if (nature === 'challenging') return 'Challenging';
    return 'Neutral';
  };

  const houseAngleLabel = (house: number) => {
    if (house === 1) return 'ASC';
    if (house === 4) return 'IC';
    if (house === 7) return 'DSC';
    if (house === 10) return 'MC';
    return null;
  };

  return (
    <div className="space-y-6">
      <header className="space-y-4 pb-5 border-b border-hairline">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-accent font-medium">
              {lang === 'vi'
                ? 'CHIÊM TINH HỌC TÂY PHƯƠNG · BẢN ĐỒ SAO BẢN MỆNH'
                : 'WESTERN ASTROLOGY · NATAL CHART'}
            </p>
            <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-ink mt-1">
              {lang === 'vi' ? 'Bản Đồ Sao Cá Nhân' : 'Personal Natal Chart'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <SelectField
              ariaLabel={lang === 'vi' ? 'Hệ thống Nhà' : 'House System'}
              value={houseSystem}
              onChange={(v) => setHouseSystem(v as HouseSystem)}
              options={[
                { value: 'placidus', label: 'Placidus' },
                { value: 'whole_sign', label: 'Whole Sign' },
              ]}
              className="w-[126px]"
            />

            <SelectField
              ariaLabel={lang === 'vi' ? 'Chủ đề bản xuất' : 'Export Theme'}
              value={exportTheme}
              onChange={(v) => setExportTheme(v as KerykeionTheme)}
              options={[
                { value: 'classic', label: lang === 'vi' ? 'Xuất: Cổ điển' : 'Export: Classic' },
                { value: 'dark', label: lang === 'vi' ? 'Xuất: Đêm Thiên Văn' : 'Export: Dark' },
                { value: 'bw', label: lang === 'vi' ? 'Xuất: Trắng Đen In Ấn' : 'Export: Print B&W' },
              ]}
              className="w-[172px]"
            />

            <FilterChip
              active={anonymizeExport}
              onToggle={() => setAnonymizeExport((prev) => !prev)}
              label={lang === 'vi' ? 'Ẩn danh' : 'Anonymize'}
              icon={<EyeOff className="w-3.5 h-3.5" />}
            />

            <button
              type="button"
              onClick={() => handleExportPng(2)}
              className="px-3 py-1.5 rounded-md bg-accent text-accent-ink hover:opacity-90 font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Tải ảnh HD' : 'Download HD'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportPng(3)}
              className="px-3 py-1.5 rounded-md border border-hairline bg-surface hover:border-accent font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Tải ảnh in ấn (3x)' : 'Print HD (3x)'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportVector}
              className="px-3 py-1.5 rounded-md border border-hairline bg-surface hover:border-accent inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Tải bản Vector' : 'Download Vector'}</span>
            </button>
          </div>
        </div>
      </header>

      {chart.warnings.length > 0 && (
        <div className="rounded-md border border-accent/40 bg-surface p-3.5 text-xs text-ink space-y-1">
          {chart.warnings.map((w, idx) => (
            <p key={idx}>{lang === 'vi' ? w.vi : w.en}</p>
          ))}
        </div>
      )}

      {/* Balanced 2-Column Desktop Dashboard */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Column: Sticky Natal Wheel + Active Inspector Bar */}
        <div className="xl:col-span-6 xl:sticky xl:top-20 space-y-3">
          <section
            className={`rounded-xl border border-hairline p-3 sm:p-5 flex flex-col items-center space-y-3 ${
              isLight ? 'bg-surface' : 'bg-[#0E152B]'
            }`}
          >
            <div
              className={`w-full flex flex-wrap items-center justify-between gap-2 text-xs ${
                isLight ? 'text-muted' : 'text-[#A9B5CE]'
              }`}
            >
              <span className="font-data uppercase tracking-wider">
                {chart.effectiveHouseSystem === 'placidus' ? 'Placidus' : 'Whole Sign'} · Tropical
              </span>
              <ToggleSwitch
                size="sm"
                checked={showTransits}
                onChange={setShowTransits}
                label={lang === 'vi' ? 'Hiện Vòng Transit Hôm Nay' : 'Overlay Live Transits'}
                className={isLight ? 'text-ink' : 'text-[#CBD5E1]'}
              />
            </div>

            <svg
              viewBox={`0 0 ${viewSize} ${viewSize}`}
              className="w-full max-w-[540px] h-auto select-none overflow-visible"
              role="img"
              aria-label={
                lang === 'vi' ? 'Vòng tròn Bản Đồ Sao Tây Phương' : 'Western Natal Chart Wheel'
              }
              onClick={() => setSelectedState(null)}
            >
              <circle
                cx={cx}
                cy={cy}
                r={rOuter + 2}
                fill={wheelPalette.outerBg}
                stroke={wheelPalette.outerRing}
                strokeWidth="1.2"
              />

              {/* 12 Element-tinted Zodiac Sectors */}
              {ZODIAC_SIGNS.map((sign) => {
                const startLon = sign.index * 30;
                const endLon = startLon + 30;
                const a1 = toWheelAngle(startLon);
                const a2 = toWheelAngle(endLon);
                const midA = toWheelAngle(startLon + 15);
                const gPt = polar(cx, cy, (rOuter + rZodiacInner) / 2, midA);

                return (
                  <g key={sign.id}>
                    <path
                      d={describeSectorPath(cx, cy, rOuter, rZodiacInner, a1, a2)}
                      fill={elementFill[sign.element]}
                      stroke={wheelPalette.sectorStroke}
                      strokeWidth="0.9"
                    />
                    <InlineSvgGlyph
                      glyphKey={getZodiacGlyphKey(sign.index)}
                      cx={gPt.x}
                      cy={gPt.y}
                      size={16}
                      color={elementStroke[sign.element]}
                      strokeWidth={2}
                    />
                  </g>
                );
              })}

              {/* 1° & 5° degree ticks */}
              {Array.from({ length: 72 }, (_, i) => {
                const deg = i * 5;
                const a = toWheelAngle(deg);
                const isSign = deg % 30 === 0;
                const p1 = polar(cx, cy, rZodiacInner, a);
                const p2 = polar(cx, cy, rZodiacInner - (isSign ? 8 : 4.5), a);
                return (
                  <line
                    key={deg}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={wheelPalette.tickStroke}
                    strokeWidth={isSign ? 1.1 : 0.6}
                    opacity={isSign ? 0.8 : 0.5}
                  />
                );
              })}

              <circle
                cx={cx}
                cy={cy}
                r={rZodiacInner}
                fill="none"
                stroke={wheelPalette.innerRing}
                strokeWidth="1.2"
              />
              <circle
                cx={cx}
                cy={cy}
                r={rHouseInner}
                fill={wheelPalette.innerBg}
                stroke={wheelPalette.innerRing}
                strokeWidth="1"
              />
              <circle
                cx={cx}
                cy={cy}
                r={rAspect}
                fill="none"
                stroke={wheelPalette.aspectRing}
                strokeWidth="0.7"
                strokeDasharray="3 3"
              />

              {/* 12 House Cusps + Unclipped ASC / DSC / MC / IC */}
              {chart.houseCuspsDetailed.map((cusp, idx) => {
                const a = toWheelAngle(cusp.longitude);
                const isAngle = idx === 0 || idx === 3 || idx === 6 || idx === 9;
                const pOut = polar(cx, cy, rZodiacInner, a);
                const pIn = polar(cx, cy, rHouseInner, a);

                const nextLon =
                  chart.houseCuspsDetailed[(idx + 1) % 12]?.longitude ?? (cusp.longitude + 30) % 360;
                const span = ((nextLon - cusp.longitude + 360) % 360) || 30;
                const midPt = polar(cx, cy, rHouseInner + 11, toWheelAngle(cusp.longitude + span / 2));

                const angleTag =
                  idx === 0 ? 'ASC' : idx === 3 ? 'IC' : idx === 6 ? 'DSC' : idx === 9 ? 'MC' : '';
                const tagRadius = showTransits ? rOuter + 33 : rOuter + 20;
                const tagPt = angleTag ? polar(cx, cy, tagRadius, a) : null;

                return (
                  <g key={cusp.house}>
                    <line
                      x1={pOut.x}
                      y1={pOut.y}
                      x2={pIn.x}
                      y2={pIn.y}
                      stroke={isAngle ? wheelPalette.angleLine : wheelPalette.houseLine}
                      strokeWidth={isAngle ? 1.8 : 0.85}
                    />
                    <text
                      x={midPt.x}
                      y={midPt.y + 3}
                      textAnchor="middle"
                      fontSize="8"
                      fontFamily="monospace"
                      fill={wheelPalette.houseNum}
                    >
                      {cusp.house}
                    </text>
                    {tagPt && (
                      <text
                        x={tagPt.x}
                        y={tagPt.y + 3.5}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="700"
                        letterSpacing="0.06em"
                        fill={wheelPalette.angleText}
                        stroke={wheelPalette.textHalo}
                        strokeWidth="3"
                        paintOrder="stroke"
                      >
                        {angleTag}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Aspect Chords with 10px transparent hit-area */}
              {majorAspects.slice(0, 28).map((asp, idx) => {
                const pa = planetByName.get(asp.planetA);
                const pb = planetByName.get(asp.planetB);
                if (!pa || !pb) return null;
                const ptA = polar(cx, cy, rAspect, toWheelAngle(pa.longitude));
                const ptB = polar(cx, cy, rAspect, toWheelAngle(pb.longitude));
                const highlighted = isAspectHighlighted(pa.id, pb.id);
                const chordOpacity = activeState ? (highlighted ? 1 : 0.12) : 0.72;
                const stroke =
                  asp.nature === 'harmonious'
                    ? wheelPalette.chordHarm
                    : asp.nature === 'challenging'
                      ? wheelPalette.chordChal
                      : wheelPalette.chordNeut;
                return (
                  <g key={`${pa.id}-${pb.id}-${idx}`}>
                    <line
                      x1={ptA.x}
                      y1={ptA.y}
                      x2={ptB.x}
                      y2={ptB.y}
                      stroke={stroke}
                      strokeWidth={highlighted ? 2.5 : 1.1}
                      opacity={chordOpacity}
                      strokeDasharray={asp.type === 'sextile' ? '3 2.5' : undefined}
                      className="transition-opacity duration-150 pointer-events-none"
                    />
                    <line
                      x1={ptA.x}
                      y1={ptA.y}
                      x2={ptB.x}
                      y2={ptB.y}
                      stroke="transparent"
                      strokeWidth={10}
                      className="cursor-pointer"
                      onMouseEnter={() =>
                        setHoveredState({
                          type: 'aspect',
                          p1: pa.id,
                          p2: pb.id,
                          aspectType: asp.type,
                        })
                      }
                      onMouseLeave={() => setHoveredState(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelectAspect(pa.id, pb.id, asp.type);
                      }}
                    />
                  </g>
                );
              })}

              {/* Collision-Resolved Planets with 17px transparent hit-area */}
              {chart.planets.map((pl) => {
                const trueAngle = toWheelAngle(pl.longitude);
                const dispAngle = resolvedAngles[pl.id] ?? trueAngle;
                const tickStart = polar(cx, cy, rZodiacInner - 1, trueAngle);
                const tickEnd = polar(cx, cy, rPlanet + 10, dispAngle);
                const badgePt = polar(cx, cy, rPlanet, dispAngle);
                const degPt = polar(cx, cy, rDegree, dispAngle);
                const color = elementStroke[pl.element];
                const active = isPlanetActive(pl.id);
                const dimmed = Boolean(activeState && !active);

                return (
                  <g
                    key={pl.id}
                    opacity={dimmed ? 0.35 : 1}
                    className="transition-opacity duration-150"
                  >
                    <line
                      x1={tickStart.x}
                      y1={tickStart.y}
                      x2={tickEnd.x}
                      y2={tickEnd.y}
                      stroke={color}
                      strokeWidth={active ? 1.4 : 0.85}
                      opacity={active ? 0.95 : 0.65}
                    />
                    {active && (
                      <circle
                        cx={badgePt.x}
                        cy={badgePt.y}
                        r={14}
                        fill="none"
                        stroke={color}
                        strokeWidth="1.2"
                        opacity="0.55"
                      />
                    )}
                    <circle
                      cx={badgePt.x}
                      cy={badgePt.y}
                      r={10.5}
                      fill={active ? wheelPalette.badgeActiveBg : wheelPalette.badgeBg}
                      stroke={color}
                      strokeWidth={active ? 2 : 1.2}
                    />
                    <InlineSvgGlyph
                      glyphKey={pl.id}
                      cx={badgePt.x}
                      cy={badgePt.y}
                      size={12.5}
                      color={color}
                      strokeWidth={2}
                    />
                    <text
                      x={degPt.x}
                      y={degPt.y + 2.5}
                      textAnchor="middle"
                      fontFamily="monospace"
                      fontSize="7.5"
                      fontWeight="600"
                      fill={wheelPalette.degText}
                      stroke={wheelPalette.textHalo}
                      strokeWidth="2.6"
                      paintOrder="stroke"
                      className="pointer-events-none"
                    >
                      {Math.floor(pl.degreeInSign)}°{pl.retrograde ? 'R' : ''}
                    </text>
                    <circle
                      cx={badgePt.x}
                      cy={badgePt.y}
                      r={17}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredState({ type: 'planet', planetId: pl.id })}
                      onMouseLeave={() => setHoveredState(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelectPlanet(pl.id);
                      }}
                    />
                  </g>
                );
              })}

              {/* Optional Outer Transit Ring */}
              {showTransits &&
                chart.transits.map((tr) => {
                  const pt = polar(cx, cy, rOuter + 14, toWheelAngle(tr.longitude));
                  return (
                    <g key={`tr-${tr.id}`}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="7.5"
                        fill={wheelPalette.transitBg}
                        stroke={wheelPalette.transitStroke}
                        strokeWidth="1"
                      />
                      <InlineSvgGlyph
                        glyphKey={tr.id}
                        cx={pt.x}
                        cy={pt.y}
                        size={10}
                        color={wheelPalette.transitStroke}
                        strokeWidth={2}
                      />
                    </g>
                  );
                })}
            </svg>
          </section>

          {/* Active Inspector Bar */}
          <div className="rounded-xl border border-hairline bg-surface px-4 py-3 text-xs min-h-[76px] flex items-center justify-between gap-3">
            {inspectedPlanet ? (
              <>
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <AstroGlyph glyphKey={inspectedPlanet.id} size={16} className="text-accent" />
                    <span className="font-heading text-sm font-semibold text-ink">
                      {lang === 'vi' ? inspectedPlanet.nameVi : inspectedPlanet.nameEn}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-bg border border-hairline font-data text-ink">
                      <AstroGlyph
                        glyphKey={getZodiacGlyphKey(inspectedPlanet.signIndex)}
                        size={12}
                        className="text-accent"
                      />
                      {inspectedPlanet.formattedDegree}{' '}
                      {lang === 'vi' ? inspectedPlanet.signVi : inspectedPlanet.signEn}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-bg border border-hairline font-data text-muted">
                      {(() => {
                        const h =
                          chart.effectiveHouseSystem === 'placidus'
                            ? inspectedPlanet.housePlacidus
                            : inspectedPlanet.houseWholeSign;
                        return h ? (lang === 'vi' ? `Nhà ${h}` : `House ${h}`) : '—';
                      })()}
                    </span>
                    {inspectedPlanet.retrograde && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-700 dark:text-rose-400 font-data text-[10px]">
                        Rx
                      </span>
                    )}
                  </div>
                  <p className="text-muted leading-relaxed">
                    {lang === 'vi'
                      ? (PLANET_INTERPRETATION_VI[inspectedPlanet.id] ??
                        'Điểm nhạy chiêm tinh trên bản đồ sao bản mệnh.')
                      : (PLANET_INTERPRETATION_EN[inspectedPlanet.id] ??
                        'Sensitive natal point in the chart.')}
                  </p>
                </div>
                {selectedState && (
                  <button
                    type="button"
                    onClick={() => setSelectedState(null)}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-hairline bg-bg text-muted hover:text-ink hover:border-accent cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{lang === 'vi' ? 'Bỏ chọn' : 'Clear'}</span>
                  </button>
                )}
              </>
            ) : inspectedAspect ? (
              <>
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <AstroGlyph glyphKey={inspectedAspect.type} size={16} className="text-accent" />
                    <span className="font-heading text-sm font-semibold text-ink">
                      {lang === 'vi' ? inspectedAspect.planetAVi : inspectedAspect.planetA}{' '}
                      <span className="text-accent">
                        {lang === 'vi' ? inspectedAspect.nameVi : inspectedAspect.nameEn}
                      </span>{' '}
                      {lang === 'vi' ? inspectedAspect.planetBVi : inspectedAspect.planetB}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-bg border border-hairline font-data text-muted">
                      {inspectedAspect.angle}° · orb {inspectedAspect.orb.toFixed(2)}°
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border text-[11px] font-medium ${natureBadgeStyle(inspectedAspect.nature)}`}
                    >
                      {natureLabel(inspectedAspect.nature)}
                    </span>
                  </div>
                  <p className="text-muted leading-relaxed">
                    {lang === 'vi'
                      ? ASPECT_INTERPRETATION_VI[inspectedAspect.type]
                      : ASPECT_INTERPRETATION_EN[inspectedAspect.type]}
                  </p>
                </div>
                {selectedState && (
                  <button
                    type="button"
                    onClick={() => setSelectedState(null)}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-hairline bg-bg text-muted hover:text-ink hover:border-accent cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{lang === 'vi' ? 'Bỏ chọn' : 'Clear'}</span>
                  </button>
                )}
              </>
            ) : (
              <p className="text-muted leading-relaxed">
                {lang === 'vi'
                  ? 'Nhấp hoặc di chuột lên hành tinh, dây góc chiếu trên vòng tròn hoặc bảng bên cạnh để đối chiếu đồng bộ.'
                  : 'Click or hover any planet, aspect chord, or table row to inspect across all views.'}
              </p>
            )}
          </div>
        </div>

        {/* Right Column: Compact 2-Card Strip + Segmented Tabs (ZERO internal vertical scrollboxes) */}
        <section className="xl:col-span-6 space-y-4">
          {/* Top Compact 2-Card Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-hairline bg-surface p-3.5 space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-accent">
                {lang === 'vi' ? '4 Nguyên Tố' : 'Elements Balance'}
              </h2>
              {chart.elementsDistribution.map((el) => (
                <div key={el.key} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-ink">{lang === 'vi' ? el.labelVi : el.labelEn}</span>
                    <span className="font-data tabular-nums text-muted">{el.percentage}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-bg overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${Math.max(4, el.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-hairline bg-surface p-3.5 flex flex-col justify-between space-y-2.5">
              <div className="space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-accent">
                  {lang === 'vi' ? '3 Phẩm Chất & Pha Mặt Trăng' : 'Qualities & Lunar Phase'}
                </h2>
                {chart.qualitiesDistribution.map((q) => (
                  <div key={q.key} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-ink">{lang === 'vi' ? q.labelVi : q.labelEn}</span>
                      <span className="font-data tabular-nums text-muted">{q.percentage}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-bg overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent-secondary"
                        style={{ width: `${Math.max(4, q.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-hairline flex items-center gap-2 text-xs">
                <Moon className="w-4 h-4 text-accent shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium text-ink truncate">
                    {lang === 'vi' ? chart.lunarPhase.nameVi : chart.lunarPhase.nameEn}
                  </p>
                  <p className="text-[11px] text-muted font-data">
                    {lang === 'vi' ? 'Độ sáng:' : 'Illumination:'}{' '}
                    {chart.lunarPhase.illuminationPct}% ({chart.lunarPhase.angleDeg}°)
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Segmented Tab Panel (No nested vertical scrollbars) */}
          <div className="rounded-xl border border-hairline bg-surface overflow-hidden">
            <div
              role="tablist"
              aria-label={lang === 'vi' ? 'Chi tiết bản đồ sao' : 'Chart Details'}
              className="grid grid-cols-3 p-1.5 gap-1 bg-bg/60 border-b border-hairline text-xs"
            >
              {(
                [
                  {
                    key: 'planets' as const,
                    vi: 'Tọa Độ Hành Tinh',
                    en: 'Planetary Positions',
                  },
                  {
                    key: 'aspects' as const,
                    vi: 'Ma Trận Góc Chiếu',
                    en: 'Aspect Matrix',
                  },
                  {
                    key: 'houses' as const,
                    vi: '12 Đỉnh Nhà',
                    en: '12 House Cusps',
                  },
                ] as const
              ).map((tab) => {
                const isSelected = rightTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setRightTab(tab.key)}
                    className={`relative px-2.5 py-2 rounded-lg font-medium transition-colors cursor-pointer truncate ${
                      isSelected ? 'text-accent' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="western-right-tab-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-surface shadow-sm border border-hairline"
                      />
                    )}
                    <span className="relative z-10">{lang === 'vi' ? tab.vi : tab.en}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={rightTab}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
              >
                {rightTab === 'planets' && (
              <div className="divide-y divide-hairline text-xs">
                {chart.planets.map((pl) => {
                  const house =
                    chart.effectiveHouseSystem === 'placidus'
                      ? pl.housePlacidus
                      : pl.houseWholeSign;
                  const active = isPlanetActive(pl.id);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onMouseEnter={() => setHoveredState({ type: 'planet', planetId: pl.id })}
                      onMouseLeave={() => setHoveredState(null)}
                      onClick={() => toggleSelectPlanet(pl.id)}
                      className={`w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-accent/12 border-l-2 border-l-accent'
                          : 'hover:bg-bg/60 border-l-2 border-l-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <AstroGlyph glyphKey={pl.id} size={15} className="text-accent" />
                        <span className="font-medium text-ink truncate">
                          {lang === 'vi' ? pl.nameVi : pl.nameEn}
                        </span>
                        {pl.retrograde && (
                          <span className="text-[10px] font-data px-1 rounded bg-rose-500/15 text-rose-700 dark:text-rose-400">
                            Rx
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0 font-data tabular-nums">
                        <AstroGlyph
                          glyphKey={getZodiacGlyphKey(pl.signIndex)}
                          size={14}
                          className="text-muted"
                        />
                        <span className="text-ink">
                          {pl.formattedDegree} {lang === 'vi' ? pl.signVi : pl.signEn}
                        </span>
                        <span className="text-muted w-7 text-right">
                          {house ? `H${house}` : '—'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {rightTab === 'aspects' && (
              <div className="p-4 space-y-4">
                <AspectMatrixGrid
                  planets={chart.planets}
                  aspects={chart.aspects}
                  lang={lang}
                  activeSelection={activeState}
                  onSelect={setSelectedState}
                  onHover={setHoveredState}
                  embedded
                />

                {/* Compact Notable-Aspects Summary List */}
                <div className="pt-3 border-t border-hairline space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <h3 className="font-semibold uppercase tracking-wider text-accent">
                      {lang === 'vi' ? 'Góc Chiếu Nổi Bật' : 'Notable Aspects'}
                    </h3>
                    <span className="text-[11px] text-muted">
                      {lang === 'vi' ? 'Sắp theo độ lệch chặt nhất' : 'Tightest orbs'}
                    </span>
                  </div>
                  <div className="divide-y divide-hairline rounded-lg border border-hairline overflow-hidden">
                    {notableAspects.map((asp, idx) => {
                      const p1Id = planetByName.get(asp.planetA)?.id ?? asp.planetA;
                      const p2Id = planetByName.get(asp.planetB)?.id ?? asp.planetB;
                      const highlighted = isAspectHighlighted(p1Id, p2Id);
                      return (
                        <button
                          key={`${p1Id}-${p2Id}-${idx}`}
                          type="button"
                          onMouseEnter={() =>
                            setHoveredState({
                              type: 'aspect',
                              p1: p1Id,
                              p2: p2Id,
                              aspectType: asp.type,
                            })
                          }
                          onMouseLeave={() => setHoveredState(null)}
                          onClick={() => toggleSelectAspect(p1Id, p2Id, asp.type)}
                          className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-xs text-left transition-colors cursor-pointer ${
                            highlighted ? 'bg-accent/12' : 'bg-bg/30 hover:bg-bg/70'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <AstroGlyph
                              glyphKey={asp.type}
                              size={14}
                              className={
                                asp.nature === 'harmonious'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : asp.nature === 'challenging'
                                    ? 'text-rose-700 dark:text-rose-400'
                                    : 'text-amber-700 dark:text-amber-300'
                              }
                            />
                            <span className="text-ink truncate">
                              <strong>{lang === 'vi' ? asp.planetAVi : asp.planetA}</strong>{' '}
                              <span className="text-muted">
                                {lang === 'vi' ? asp.nameVi : asp.nameEn}
                              </span>{' '}
                              <strong>{lang === 'vi' ? asp.planetBVi : asp.planetB}</strong>
                            </span>
                          </div>
                          <span className="font-data tabular-nums text-muted shrink-0">
                            {asp.orb.toFixed(2)}°
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {rightTab === 'houses' && (
              <div className="divide-y divide-hairline text-xs">
                {chart.houseCuspsDetailed.map((cusp) => {
                  const angleTag = houseAngleLabel(cusp.house);
                  return (
                    <div
                      key={cusp.house}
                      className="px-4 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-data text-muted w-6">H{cusp.house}</span>
                        <span className="font-medium text-ink">
                          {lang === 'vi' ? `Nhà ${cusp.house}` : `House ${cusp.house}`}
                        </span>
                        {angleTag && (
                          <span className="px-1.5 py-0.5 rounded bg-accent/15 text-accent font-data text-[10px] font-semibold">
                            {angleTag}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 font-data tabular-nums">
                        <AstroGlyph
                          glyphKey={getZodiacGlyphKey(cusp.signIndex)}
                          size={14}
                          className="text-accent"
                        />
                        <span className="text-ink">
                          {cusp.formattedDegree} {lang === 'vi' ? cusp.signVi : cusp.signEn}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>
      </div>

      {/* Compact Assistant Trigger Bar */}
      <section className="rounded-xl border border-hairline bg-surface p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-accent/15 text-accent inline-flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-heading text-sm font-semibold text-ink">
                {lang === 'vi' ? 'Trợ lý Minh Kính · Chiêm Tinh Tây Phương' : 'Minh Kinh Assistant · Western Natal'}
              </h2>
              <p className="text-xs text-muted truncate">
                {lang === 'vi'
                  ? 'Luận giải sâu Big Three, các góc chiếu trọng yếu và hành tinh bạn đang chọn.'
                  : 'Deep synthesis of your Big Three, key aspects, and currently selected placement.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => askAssistant(undefined, 'western')}
            className="px-3.5 py-2 rounded-lg bg-accent text-accent-ink hover:opacity-90 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? 'Hỏi Trợ lý về Bản đồ sao' : 'Ask Assistant about Natal Chart'}</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {(lang === 'vi' ? suggestedQuestionsVi : suggestedQuestionsEn).map((q, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => askAssistant(q, 'western')}
              className="text-left text-xs px-3 py-1.5 rounded-full border border-hairline bg-bg hover:border-accent text-muted hover:text-ink transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
