'use client';

import React, { useMemo, useState } from 'react';
import { Download, EyeOff, FileDown, Layers, Moon, Sun } from 'lucide-react';
import { useAppContext } from './AppContext.tsx';
import { calculateZiWeiChart } from '../engines/ziwei.ts';
import { buildZiWeiSheetSvg } from '../utils/ziwei-sheet-svg.ts';
import { downloadSvgString, exportSvgStringAsPng } from '../utils/export-png.ts';
import { ZiWeiPalaceCard } from './ziwei/ZiWeiPalaceCard.tsx';
import { ZiWeiSvgOverlay } from './ziwei/ZiWeiSvgOverlay.tsx';
import { ZiWeiInsightPanel } from './ziwei/ZiWeiInsightPanel.tsx';
import { useRegisterReadingContext } from './AssistantContext.tsx';
import { ToggleSwitch } from './ui/ToggleSwitch.tsx';
import { FilterChip } from './ui/FilterChip.tsx';
import { SelectField } from './ui/SelectField.tsx';
import { NumberStepper } from './ui/NumberStepper.tsx';
import type { LeapMonthMode, LateZiMode, ZiWeiMutagen, ZiWeiSchool } from '../engines/types.ts';

const SCHOOL_OPTIONS: Array<{ id: ZiWeiSchool; vi: string; en: string }> = [
  { id: 'nam_phai', vi: 'Nam Phái (Tam Hợp)', en: 'Southern (San He)' },
  { id: 'thien_luong', vi: 'Thiên Lương (Việt Nam)', en: 'Thien Luong (VN)' },
  { id: 'trung_chau', vi: 'Trung Châu Phái', en: 'Zhongzhou School' },
  { id: 'bac_phai', vi: 'Bắc Phái (Phi Tinh)', en: 'Northern (Flying Star)' },
];

export function ZiWeiView() {
  const { lang, activeProfile, colorScheme, toggleColorScheme } = useAppContext();

  const [school, setSchool] = useState<ZiWeiSchool>('nam_phai');
  const [leapMonthMode, setLeapMonthMode] = useState<LeapMonthMode>('split_15');
  const [lateZiMode, setLateZiMode] = useState<LateZiMode>('next_day');
  const [lunarTimezone, setLunarTimezone] = useState<7 | 8>(7);

  const [selectedBranch, setSelectedBranch] = useState<number | null>(null);
  const [majorLimitOverride, setMajorLimitOverride] = useState<number | undefined>(undefined);
  const [annualYear, setAnnualYear] = useState<number>(() => new Date().getFullYear());
  const [showFlyingLines, setShowFlyingLines] = useState(true);
  const [showMajorMutagens, setShowMajorMutagens] = useState(true);
  const [showAnnualMutagens, setShowAnnualMutagens] = useState(false);
  const [anonymizeExport, setAnonymizeExport] = useState(false);
  const [activeTransform, setActiveTransform] = useState<ZiWeiMutagen | null>(null);

  const chart = useMemo(
    () =>
      calculateZiWeiChart(
        activeProfile,
        { school, leapMonthMode, lateZiMode, lunarTimezone },
        { activeMajorLimitBranch: majorLimitOverride, activeAnnualYear: annualYear },
      ),
    [activeProfile, school, leapMonthMode, lateZiMode, lunarTimezone, majorLimitOverride, annualYear],
  );

  const lifePalace = chart.palaces.find((p) => p.isLifePalace) ?? chart.palaces[0];
  const resolvedSelectedBranch = selectedBranch ?? lifePalace.branchIndex;
  const selectedPalace =
    chart.palaces.find((p) => p.branchIndex === resolvedSelectedBranch) ?? lifePalace;

  const sanFangSet = useMemo(
    () => new Set(selectedPalace.sanFangSiZheng),
    [selectedPalace],
  );

  const activeFlyingTargetBranch = useMemo(() => {
    if (!activeTransform || !showFlyingLines) return null;
    const match = selectedPalace.flyingMutagens.find((fm) => fm.mutagen === activeTransform);
    return match ? match.targetBranchIndex : null;
  }, [activeTransform, showFlyingLines, selectedPalace]);

  const schoolLabel =
    SCHOOL_OPTIONS.find((s) => s.id === school)?.[lang === 'vi' ? 'vi' : 'en'] ?? school;

  const gridCells = useMemo(() => {
    const byPos = new Map<string, (typeof chart.palaces)[number]>();
    for (const p of chart.palaces) {
      byPos.set(`${p.gridRow}-${p.gridCol}`, p);
    }
    return byPos;
  }, [chart.palaces]);

  const deterministicSignature = `${activeProfile.birthDate}-${activeProfile.birthTime ?? 'unknown'}-${activeProfile.gender}-${school}-${leapMonthMode}-${lateZiMode}-${lunarTimezone}-${chart.activeMajorLimitBranch}-${annualYear}`;

  const chartSummary = useMemo(() => {
    const lifeStars = lifePalace.stars.map((s) => s.nameVi).join(', ');
    const patternList = chart.patterns.map((p) => p.nameVi).join(', ') || 'Cân bằng';
    const mutagens = chart.birthYearMutagens
      .map((m) => `${m.mutagen}: ${m.starName} (${m.palaceNameVi})`)
      .join('; ');
    return [
      `Trường phái: ${schoolLabel}. Âm lịch: ${chart.lunarDate.day}/${chart.lunarDate.month}/${chart.lunarDate.year} (${chart.lunarDate.yearStem} ${chart.lunarDate.yearBranch}, giờ ${chart.lunarDate.hourBranch}).`,
      `${chart.yinYangDirectionVi}, ${chart.cucNameVi}, Nạp âm ${chart.napAmVi}. Mệnh chủ ${chart.menhChu}, Thân chủ ${chart.thanChu}.`,
      `Cung Mệnh tại ${lifePalace.stemName} ${lifePalace.branchName}: ${lifeStars}.`,
      `Cung đang chọn: ${selectedPalace.palaceNameVi} (${selectedPalace.stemName} ${selectedPalace.branchName}) - Sao: ${selectedPalace.stars.map((s) => s.nameVi).join(', ')}.`,
      `Tứ Hóa Năm Sinh: ${mutagens}.`,
      `Cách cục nổi bật: ${patternList}.`,
    ].join('\n');
  }, [chart, lifePalace, selectedPalace, schoolLabel]);

  const ragEntities = useMemo(() => {
    const stars = new Set<string>();
    for (const s of lifePalace.stars.slice(0, 6)) stars.add(s.nameVi);
    for (const s of selectedPalace.stars.slice(0, 6)) stars.add(s.nameVi);
    for (const p of chart.patterns.slice(0, 4)) stars.add(p.nameVi);
    stars.add(chart.cucNameVi);
    return Array.from(stars);
  }, [lifePalace, selectedPalace, chart]);

  useRegisterReadingContext({
    system: 'tu_vi',
    labelVi: `Tử Vi · Cung ${selectedPalace.palaceNameVi}`,
    labelEn: `Zi Wei · ${selectedPalace.palaceNameEn}`,
    school: chart.config.school,
    deterministicSignature: `${deterministicSignature}-p${selectedPalace.branchIndex}`,
    chartSummary,
    entities: ragEntities,
    suggestedQuestionsVi: [
      `Phân tích cung ${selectedPalace.palaceNameVi} và Phi Hóa Tứ Hóa từ Can ${selectedPalace.stemName}.`,
      'Tổng luận các Cách Cục nổi bật và trục Mệnh – Thân của lá số này.',
      `Xem vận hạn Lưu Niên ${chart.activeAnnualYear} và trọng tâm Đại Hạn hiện tại.`,
    ],
    suggestedQuestionsEn: [
      `Analyze the ${selectedPalace.palaceNameEn} Palace and its Flying Four Mutagens.`,
      'Synthesize the key classical patterns and Life–Body axis of this chart.',
      `Review the ${chart.activeAnnualYear} annual cycle and current Major Limit.`,
    ],
  });

  const handleExportPng = async () => {
    const sheet = buildZiWeiSheetSvg({
      chart,
      lang,
      dark: colorScheme === 'dark',
      anonymized: anonymizeExport,
      selectedBranch: resolvedSelectedBranch,
      schoolLabel,
    });
    await exportSvgStringAsPng(
      sheet.svg,
      `minh-kinh-tu-vi-${activeProfile.birthDate}`,
      sheet.width,
      sheet.height,
      2,
      sheet.bgColor,
    );
  };

  const handleExportSvg = () => {
    const sheet = buildZiWeiSheetSvg({
      chart,
      lang,
      dark: colorScheme === 'dark',
      anonymized: anonymizeExport,
      selectedBranch: resolvedSelectedBranch,
      schoolLabel,
    });
    downloadSvgString(sheet.svg, `minh-kinh-tu-vi-${activeProfile.birthDate}.svg`);
  };

  const renderCell = (row: number, col: number) => {
    const palace = gridCells.get(`${row}-${col}`);
    if (!palace) return null;
    return (
      <ZiWeiPalaceCard
        key={palace.branchIndex}
        palace={palace}
        lang={lang}
        isSelected={palace.branchIndex === resolvedSelectedBranch}
        isInSanFang={sanFangSet.has(palace.branchIndex)}
        isActiveMajorLimit={palace.branchIndex === chart.activeMajorLimitBranch}
        isActiveAnnual={palace.branchIndex === chart.annualPalaceBranchIndex}
        isFlyingTarget={activeFlyingTargetBranch === palace.branchIndex}
        highlightedMutagen={activeFlyingTargetBranch === palace.branchIndex ? activeTransform : null}
        showMajorMutagens={showMajorMutagens}
        showAnnualMutagens={showAnnualMutagens}
        onSelect={(b) => setSelectedBranch(b)}
        onSelectMajorLimit={(b) => setMajorLimitOverride(b)}
      />
    );
  };

  return (
    <div className="space-y-4">
      {/* Header & Compact Toolbar */}
      <header className="space-y-3 pb-3.5 border-b border-hairline">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-accent font-medium">
              {lang === 'vi'
                ? 'Tử Vi Đẩu Số · Ngũ Hổ Độn & Phi Hóa Tứ Hóa 4 Tầng'
                : 'Zi Wei Dou Shu · 4-Layer Si Hua & Classical Patterns'}
            </p>
            <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-ink mt-0.5">
              {lang === 'vi' ? 'Thiên Bàn 12 Cung Minh Kính' : '12-Palace Zi Wei Celestial Board'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={toggleColorScheme}
              className="px-2.5 py-1.5 rounded-md border border-hairline bg-surface hover:border-accent inline-flex items-center gap-1.5 cursor-pointer"
            >
              {colorScheme === 'light' ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-accent" />
                  <span>{lang === 'vi' ? 'Tối' : 'Dark'}</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-accent" />
                  <span>{lang === 'vi' ? 'Sáng' : 'Light'}</span>
                </>
              )}
            </button>

            <div className="px-2.5 py-1 rounded-md border border-hairline bg-surface inline-flex items-center gap-1.5">
              <EyeOff className="w-3.5 h-3.5 text-muted shrink-0" />
              <ToggleSwitch
                size="sm"
                checked={anonymizeExport}
                onChange={setAnonymizeExport}
                label={lang === 'vi' ? 'Ẩn danh' : 'Anonymize'}
              />
            </div>

            <button
              type="button"
              onClick={handleExportPng}
              className="px-2.5 py-1.5 rounded-md bg-accent text-accent-ink hover:opacity-90 font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PNG 2x</span>
            </button>
            <button
              type="button"
              onClick={handleExportSvg}
              className="px-2.5 py-1.5 rounded-md border border-hairline bg-surface hover:border-accent inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{lang === 'vi' ? 'Bản in nét' : 'Print Sheet'}</span>
            </button>
          </div>
        </div>

        {/* School & Rule Config Controls + Layer FilterChips */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
          <div className="col-span-2">
            <label htmlFor="zw-school" className="block text-[10.5px] text-muted mb-0.5">
              {lang === 'vi' ? 'Trường phái Tứ Hóa' : 'Si Hua School'}
            </label>
            <SelectField
              id="zw-school"
              ariaLabel={lang === 'vi' ? 'Trường phái Tứ Hóa' : 'Si Hua School'}
              value={school}
              onChange={(v) => setSchool(v as ZiWeiSchool)}
              options={SCHOOL_OPTIONS.map((opt) => ({
                value: opt.id,
                label: lang === 'vi' ? opt.vi : opt.en,
              }))}
            />
          </div>

          <div>
            <label htmlFor="zw-annual" className="block text-[10.5px] text-muted mb-0.5">
              {lang === 'vi' ? 'Lưu Niên (Năm xem)' : 'Annual Year'}
            </label>
            <NumberStepper
              id="zw-annual"
              ariaLabel={lang === 'vi' ? 'Lưu Niên (Năm xem)' : 'Annual Year'}
              min={1920}
              max={2100}
              value={annualYear}
              onChange={setAnnualYear}
              className="w-full justify-between"
            />
          </div>

          <div>
            <label htmlFor="zw-leap" className="block text-[10.5px] text-muted mb-0.5">
              {lang === 'vi' ? 'Tháng Nhuận' : 'Leap Month'}
            </label>
            <SelectField
              id="zw-leap"
              ariaLabel={lang === 'vi' ? 'Tháng Nhuận' : 'Leap Month'}
              value={leapMonthMode}
              onChange={(v) => setLeapMonthMode(v as LeapMonthMode)}
              options={[
                { value: 'split_15', label: lang === 'vi' ? 'Chia ngày 15' : 'Split 15th' },
                { value: 'same_month', label: lang === 'vi' ? 'Tính tháng trước' : 'Previous' },
                { value: 'next_month', label: lang === 'vi' ? 'Tính tháng sau' : 'Next' },
              ]}
            />
          </div>

          <div>
            <label htmlFor="zw-latezi" className="block text-[10.5px] text-muted mb-0.5">
              {lang === 'vi' ? 'Tý Muộn (23h–24h)' : 'Late Zi'}
            </label>
            <SelectField
              id="zw-latezi"
              ariaLabel={lang === 'vi' ? 'Tý Muộn (23h–24h)' : 'Late Zi'}
              value={lateZiMode}
              onChange={(v) => setLateZiMode(v as LateZiMode)}
              options={[
                { value: 'next_day', label: lang === 'vi' ? 'Sang ngày mới' : 'Next Day' },
                { value: 'same_day', label: lang === 'vi' ? 'Giữ ngày cũ' : 'Same Day' },
              ]}
            />
          </div>

          <div>
            <label htmlFor="zw-tz" className="block text-[10.5px] text-muted mb-0.5">
              {lang === 'vi' ? 'Múi giờ Âm lịch' : 'Lunar TZ'}
            </label>
            <SelectField
              id="zw-tz"
              ariaLabel={lang === 'vi' ? 'Múi giờ Âm lịch' : 'Lunar TZ'}
              value={String(lunarTimezone)}
              onChange={(v) => setLunarTimezone(Number(v) as 7 | 8)}
              options={[
                { value: '7', label: 'UTC+7 (VN)' },
                { value: '8', label: 'UTC+8 (TW/HK)' },
              ]}
            />
          </div>
        </div>

        {/* Layer filter chips */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1 font-medium text-ink">
            <Layers className="w-3.5 h-3.5 text-accent" />
            {lang === 'vi' ? 'Lớp hiển thị:' : 'Overlays:'}
          </span>
          <FilterChip
            active={showFlyingLines}
            onToggle={() => setShowFlyingLines((v) => !v)}
            dotColor="#2D6A56"
            label={lang === 'vi' ? 'Tia Phi Hóa Tứ Hóa' : 'Flying Si Hua Rays'}
          />
          <FilterChip
            active={showMajorMutagens}
            onToggle={() => setShowMajorMutagens((v) => !v)}
            dotColor="#9A6324"
            label={lang === 'vi' ? 'Tứ Hóa Đại Hạn (Đ)' : 'Major Limit (Đ)'}
          />
          <FilterChip
            active={showAnnualMutagens}
            onToggle={() => setShowAnnualMutagens((v) => !v)}
            dotColor="#2E5D8A"
            label={lang === 'vi' ? `Tứ Hóa Lưu Niên ${annualYear} (N)` : `Annual ${annualYear} (N)`}
          />
        </div>
      </header>

      {chart.warnings.length > 0 && (
        <div className="rounded-md border border-accent/40 bg-surface p-3.5 text-xs text-ink space-y-1">
          {chart.warnings.map((w, idx) => (
            <p key={idx}>{lang === 'vi' ? w.vi : w.en}</p>
          ))}
        </div>
      )}

      {/* Main 70/30 Workspace — locked min-w-[680px] 4x4 grid inside overflow-x-auto */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_336px] gap-5 items-start">
        <div className="min-w-0 overflow-x-auto pb-2">
          <div className="relative min-w-[680px] rounded-xl border border-hairline overflow-hidden bg-bg shadow-xs">
            <ZiWeiSvgOverlay
              palaces={chart.palaces}
              selectedBranch={resolvedSelectedBranch}
              showFlyingLines={showFlyingLines}
              activeTransform={activeTransform}
            />

            <div className="grid grid-cols-4">
              {/* Row 0: Tỵ (0,0), Ngọ (0,1), Mùi (0,2), Thân (0,3) */}
              {renderCell(0, 0)}
              {renderCell(0, 1)}
              {renderCell(0, 2)}
              {renderCell(0, 3)}

              {/* Row 1 Left: Thìn (1,0) */}
              {renderCell(1, 0)}

              {/* Center Court (2x2 spanning col 1..2, row 1..2) — transparent perimeter so z-0 rays pass behind frosted card */}
              <div className="col-span-2 row-span-2 border border-hairline bg-transparent p-5 sm:p-6 flex items-center justify-center">
                <div className="relative z-10 w-full max-w-[270px] bg-[var(--surface)]/95 backdrop-blur-xs border border-hairline rounded-xl p-3.5 shadow-sm flex flex-col justify-between text-center space-y-2.5">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-accent font-semibold">
                      Minh Kính · {schoolLabel}
                    </p>
                    <h2 className="font-heading text-lg font-bold text-ink mt-0.5 truncate">
                      {activeProfile.name}
                    </h2>
                    <p className="text-[11px] text-muted font-data tabular-nums mt-0.5">
                      {activeProfile.birthDate} ·{' '}
                      {activeProfile.birthTimeKnown && activeProfile.birthTime
                        ? activeProfile.birthTime
                        : lang === 'vi'
                          ? 'Giờ Ngọ (tạm)'
                          : 'Noon (est.)'}
                    </p>
                  </div>

                  <div className="py-2 border-y border-hairline/80 space-y-1 text-[11px]">
                    <p className="text-ink font-medium">
                      {lang === 'vi' ? 'Âm lịch:' : 'Lunar:'}{' '}
                      <span className="font-data">
                        {chart.lunarDate.day}/{chart.lunarDate.month}/{chart.lunarDate.year}
                      </span>{' '}
                      ({chart.lunarDate.yearStem} {chart.lunarDate.yearBranch} · {lang === 'vi' ? 'Giờ' : 'Hr'}{' '}
                      {chart.lunarDate.hourBranch})
                    </p>
                    <p className="text-muted">
                      {lang === 'vi' ? chart.yinYangDirectionVi : chart.yinYangDirectionEn} ·{' '}
                      <strong className="text-accent">
                        {lang === 'vi' ? chart.cucNameVi : chart.cucNameEn}
                      </strong>
                    </p>
                    <p className="text-muted">
                      {lang === 'vi' ? 'Nạp Âm:' : 'Na Yin:'}{' '}
                      <span className="text-ink font-medium">
                        {lang === 'vi' ? chart.napAmVi : chart.napAmEn}
                      </span>
                    </p>
                    <p className="text-muted">
                      {lang === 'vi' ? 'Mệnh chủ' : 'Life Lord'}:{' '}
                      <span className="text-ink">{chart.menhChu}</span> ·{' '}
                      {lang === 'vi' ? 'Thân chủ' : 'Body Lord'}:{' '}
                      <span className="text-ink">{chart.thanChu}</span>
                    </p>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-accent">
                      {lang === 'vi' ? 'Tứ Hóa Năm Sinh' : 'Natal Si Hua'}
                    </p>
                    <div className="grid grid-cols-2 gap-1 text-[10.5px]">
                      {chart.birthYearMutagens.map((m) => (
                        <button
                          key={m.mutagen}
                          type="button"
                          onClick={() => setSelectedBranch(m.branchIndex)}
                          className="px-1.5 py-0.5 rounded bg-bg border border-hairline hover:border-accent text-left truncate cursor-pointer"
                        >
                          <span className="font-semibold text-accent">{m.mutagen.replace('Hóa ', '')}:</span>{' '}
                          <span className="text-ink">{m.starName}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 1 Right: Dậu (1,3) */}
              {renderCell(1, 3)}

              {/* Row 2 Left: Mão (2,0) & Row 2 Right: Tuất (2,3) */}
              {renderCell(2, 0)}
              {renderCell(2, 3)}

              {/* Row 3: Dần (3,0), Sửu (3,1), Tý (3,2), Hợi (3,3) */}
              {renderCell(3, 0)}
              {renderCell(3, 1)}
              {renderCell(3, 2)}
              {renderCell(3, 3)}
            </div>
          </div>
        </div>

        <ZiWeiInsightPanel
          chart={chart}
          selectedPalace={selectedPalace}
          lang={lang}
          activeTransform={activeTransform}
          onActiveTransformChange={setActiveTransform}
          onSelectBranch={(b) => setSelectedBranch(b)}
        />
      </div>
    </div>
  );
}
