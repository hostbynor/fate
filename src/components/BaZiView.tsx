'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, Compass, Download, Eye, EyeOff, Sparkles, Sun } from 'lucide-react';
import { useAppContext } from './AppContext.tsx';
import { useAssistant, useRegisterReadingContext } from './AssistantContext.tsx';
import { SelectField } from './ui/SelectField.tsx';
import { FiveElementsCycleSvg } from './bazi/FiveElementsCycleSvg.tsx';
import { calculateBaZiChart } from '../engines/bazi.ts';
import { expandLuckPillarAnnuals } from '../engines/bazi-interactions.ts';
import type { BaZiPillar, FiveElement, LateZiMode } from '../engines/types.ts';
import { exportChartCardAsPng } from '../utils/export-png.ts';

const EL_TEXT: Record<FiveElement, string> = {
  Mộc: 'text-el-wood',
  Hỏa: 'text-el-fire',
  Thổ: 'text-el-earth',
  Kim: 'text-el-metal',
  Thủy: 'text-el-water',
};

const EL_BG: Record<FiveElement, string> = {
  Mộc: 'bg-el-wood',
  Hỏa: 'bg-el-fire',
  Thổ: 'bg-el-earth',
  Kim: 'bg-el-metal',
  Thủy: 'bg-el-water',
};

export function BaZiView() {
  const { lang, activeProfile, easternVariant } = useAppContext();
  const { askAssistant } = useAssistant();
  const [lateZiMode, setLateZiMode] = useState<LateZiMode>('next_day');
  const [anonymized, setAnonymized] = useState(false);
  const [selectedLuckOverride, setSelectedLuckOverride] = useState<{
    signature: string;
    index: number;
  } | null>(null);

  const chart = useMemo(
    () => calculateBaZiChart(activeProfile, lateZiMode),
    [activeProfile, lateZiMode],
  );

  const pillarsList = useMemo<Array<{ key: string; pillar: BaZiPillar | null }>>(
    () => [
      { key: 'year', pillar: chart.pillars.year },
      { key: 'month', pillar: chart.pillars.month },
      { key: 'day', pillar: chart.pillars.day },
      { key: 'hour', pillar: chart.pillars.hour },
    ],
    [chart.pillars.day, chart.pillars.hour, chart.pillars.month, chart.pillars.year],
  );

  const deterministicSignature = useMemo(() => {
    return [
      'bazi',
      activeProfile.birthDate,
      activeProfile.birthTimeKnown ? activeProfile.birthTime : 'unknown',
      activeProfile.longitude.toFixed(3),
      activeProfile.timezoneOffset,
      activeProfile.gender,
      lateZiMode,
    ].join('|');
  }, [activeProfile, lateZiMode]);

  const currentYear = chart.currentAnnualPillar.year;
  const defaultLuckIdx = useMemo(() => {
    const found = chart.luckPillars.find(
      (lp) => currentYear >= lp.startYear && currentYear <= lp.startYear + 9,
    );
    return found ? found.index : (chart.luckPillars[0]?.index ?? 0);
  }, [chart.luckPillars, currentYear]);

  const selectedLuckIdx =
    selectedLuckOverride && selectedLuckOverride.signature === deterministicSignature
      ? selectedLuckOverride.index
      : defaultLuckIdx;

  const activeLuckPillar = useMemo(
    () => chart.luckPillars.find((lp) => lp.index === selectedLuckIdx) ?? chart.luckPillars[0],
    [chart.luckPillars, selectedLuckIdx],
  );

  const expandedAnnuals = useMemo(() => {
    if (!activeLuckPillar) return [];
    return expandLuckPillarAnnuals(activeLuckPillar, chart.dayMaster.stem, chart.pillars);
  }, [activeLuckPillar, chart.dayMaster.stem, chart.pillars]);

  const chartSummary = useMemo(() => {
    const pText = pillarsList
      .map(({ pillar }) => {
        if (!pillar) return `- Trụ Giờ: Chưa rõ giờ sinh (Chế độ Tam Trụ 6 chữ)`;
        const hidden = pillar.hiddenStems.map((h) => `${h.stem}(${h.tenGodVi})`).join(', ');
        return `- ${pillar.labelVi}: ${pillar.stem} ${pillar.branch} (${pillar.tenGodVi}) · Nạp Âm ${pillar.napAmVi} · Tàng Can: ${hidden}`;
      })
      .join('\n');

    return [
      `Giờ dân dụng: ${chart.trueSolarTime.civilTimeStr} → Giờ Mặt Trời Thực: ${chart.trueSolarTime.trueSolarTimeStr} (Chênh kinh độ ${chart.trueSolarTime.longitudeOffsetMin}p, thời sai ${chart.trueSolarTime.equationOfTimeMin}p)`,
      `Tiết khí: ${chart.solarTermInfo.currentTermVi} (kế tiếp ${chart.solarTermInfo.nextTermVi}, còn ${chart.solarTermInfo.daysToBoundary} ngày)`,
      `Tứ Trụ:\n${pText}`,
      `Nhật Chủ: ${chart.dayMaster.stem} (${chart.dayMaster.polarity} ${chart.dayMaster.element}) · Điểm Vượng/Nhược: ${chart.dayMaster.strengthScore}/100 (${chart.dayMaster.strengthLevelVi}) · Đắc Lệnh: ${chart.dayMaster.dacLenh ? 'Có' : 'Không'}, Đắc Địa: ${chart.dayMaster.dacDia ? 'Có' : 'Không'}, Đắc Thế: ${chart.dayMaster.dacThe ? 'Có' : 'Không'}`,
      `Phân bổ Ngũ Hành: ${chart.elementsBreakdown.map((e) => `${e.element} ${e.percentage}%`).join(' · ')}`,
      `Dụng Thần (${chart.usefulGod.methodVi}): Dụng ${chart.usefulGod.dungThan.join(', ')} | Hỷ ${chart.usefulGod.hyThan.join(', ')} | Kỵ ${chart.usefulGod.kyThan.join(', ')}`,
      `Đại Vận 10 năm: ${chart.luckPillars.slice(0, 6).map((lp) => `${lp.startAge}-${lp.endAge}t: ${lp.stem} ${lp.branch} (${lp.tenGodVi})`).join(' | ')}`,
      `Lưu Niên ${chart.currentAnnualPillar.year}: ${chart.currentAnnualPillar.stem} ${chart.currentAnnualPillar.branch} (${chart.currentAnnualPillar.tenGodVi})`,
    ].join('\n');
  }, [chart, pillarsList]);

  const ragEntities = useMemo(() => {
    const set = new Set<string>([
      chart.dayMaster.element,
      ...chart.usefulGod.dungThan,
      chart.pillars.year.tenGodVi,
      chart.pillars.month.tenGodVi,
    ]);
    if (chart.pillars.hour) set.add(chart.pillars.hour.tenGodVi);
    return Array.from(set);
  }, [chart]);

  const suggestedQuestionsVi = useMemo(
    () => [
      'Phân tích Nhật Chủ, Thập Thần và cách ứng dụng Dụng Thần vào đời sống',
      'Môi trường nghề nghiệp phù hợp với cấu trúc Ngũ Hành của tôi',
      'Tác động của Đại Vận hiện tại và Lưu Niên năm nay',
    ],
    [],
  );

  const suggestedQuestionsEn = useMemo(
    () => [
      'Analyze my Day Master, Ten Gods, and how to cultivate my Useful God',
      'Work environments aligned with my Five Elements balance',
      'How the current 10-year Luck Pillar interacts with this year',
    ],
    [],
  );

  useRegisterReadingContext({
    system: 'bat_tu',
    labelVi: `Bát Tự · Nhật Chủ ${chart.dayMaster.stem} (${chart.dayMaster.element})`,
    labelEn: `BaZi · Day Master ${chart.dayMaster.stem} (${chart.dayMaster.element})`,
    school: 'tu_binh_truyen_thong',
    deterministicSignature,
    chartSummary,
    entities: ragEntities,
    suggestedQuestionsVi,
    suggestedQuestionsEn,
  });

  const handleExportPng = () => {
    const isInk = easternVariant === 'eastern-ink';
    exportChartCardAsPng({
      filename: `minh-kinh-bat-tu-${anonymized ? 'an-danh' : activeProfile.birthDate}`,
      title: lang === 'vi' ? 'Bát Tự Tứ Trụ (Tử Bình)' : 'Four Pillars of Destiny (BaZi)',
      subtitle: `${activeProfile.name} · ${activeProfile.birthDate} · ${activeProfile.birthPlace}`,
      anonymized,
      themeBg: isInk ? '#14110F' : '#F7F3E9',
      themeSurface: isInk ? '#1E1916' : '#EFE8D8',
      themeInk: isInk ? '#F2EBE1' : '#1E1915',
      themeMuted: isInk ? '#B6A999' : '#5A4E43',
      themeAccent: isInk ? '#E86A6B' : '#9E2A2B',
      rows: [
        {
          label: lang === 'vi' ? 'Tứ Trụ' : 'Four Pillars',
          value: `${chart.pillars.year.stem} ${chart.pillars.year.branch} · ${chart.pillars.month.stem} ${chart.pillars.month.branch} · ${chart.pillars.day.stem} ${chart.pillars.day.branch} · ${chart.pillars.hour ? `${chart.pillars.hour.stem} ${chart.pillars.hour.branch}` : 'Tam Trụ'}`,
        },
        {
          label: lang === 'vi' ? 'Giờ Mặt Trời Thực' : 'True Solar Time',
          value: `${chart.trueSolarTime.trueSolarTimeStr} (Δ ${chart.trueSolarTime.totalDeltaMin} min) · ${chart.solarTermInfo.currentTermVi}`,
        },
        {
          label: lang === 'vi' ? 'Nhật Chủ' : 'Day Master',
          value: `${chart.dayMaster.stem} (${chart.dayMaster.polarity} ${chart.dayMaster.element}) · ${chart.dayMaster.strengthScore}/100 (${chart.dayMaster.strengthLevelVi})`,
        },
        {
          label: lang === 'vi' ? 'Dụng / Hỷ / Kỵ Thần' : 'Useful / Favorable / Avoid',
          value: `${chart.usefulGod.dungThan.join(', ')} / ${chart.usefulGod.hyThan.join(', ')} / ${chart.usefulGod.kyThan.join(', ')}`,
        },
        {
          label: lang === 'vi' ? 'Ngũ Hành' : 'Five Elements',
          value: chart.elementsBreakdown.map((e) => `${e.element} ${e.percentage}%`).join(' · '),
        },
      ],
      footerNote:
        lang === 'vi'
          ? 'Minh Kính · Lập lá số theo Tiết khí & Giờ Mặt Trời Thực'
          : 'Minh Kính · Solar Terms & True Apparent Solar Time',
    });
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-hairline">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-accent font-medium">
            {lang === 'vi'
              ? 'Bát Tự Tứ Trụ · Tiết Khí & Giờ Mặt Trời Thực'
              : 'BaZi Four Pillars · Solar Terms & True Solar Time'}
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-ink mt-1">
            {lang === 'vi'
              ? 'Mệnh Bàn Tử Bình, Sinh Khắc Ngũ Hành & Đại Vận'
              : 'Four Pillars, Five-Element Cycle & Luck Pillars'}
          </h1>
          <p className="text-sm text-muted mt-2 max-w-2xl">
            {lang === 'vi'
              ? 'Xác định Trụ Năm/Tháng theo 12 Tiết Khí, hiệu chỉnh kinh độ và thời sai mặt trời, trực quan hóa vòng Sinh–Khắc Ngũ Hành và mở rộng 10 Lưu Niên kèm Hình–Xung–Hợp–Hại.'
              : 'Anchors Year/Month pillars to 12 Solar Terms with true solar time, Five-Element Sheng–Ke cycle diagram, and expandable 10-year Annual Pillars with branch interactions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <SelectField
            ariaLabel={lang === 'vi' ? 'Quy tắc giờ Tý muộn' : 'Late Zi rule'}
            value={lateZiMode}
            onChange={(val) => setLateZiMode(val as LateZiMode)}
            options={[
              {
                value: 'next_day',
                label: lang === 'vi' ? 'Tý muộn (23h): Sang ngày mới' : 'Late Zi (23h): Next day',
              },
              {
                value: 'same_day',
                label: lang === 'vi' ? 'Tý muộn (23h): Giữ ngày cũ' : 'Late Zi (23h): Same day',
              },
            ]}
            className="min-w-[210px]"
          />
          <button
            type="button"
            onClick={() => setAnonymized((v) => !v)}
            className="px-3 py-2 text-xs font-medium rounded-md border border-hairline bg-surface hover:bg-surface-elevated inline-flex items-center gap-1.5 cursor-pointer"
          >
            {anonymized ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>
              {anonymized
                ? lang === 'vi'
                  ? 'Đang Ẩn danh'
                  : 'Anonymized'
                : lang === 'vi'
                  ? 'Ẩn danh'
                  : 'Anonymize'}
            </span>
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            className="px-3.5 py-2 text-xs font-medium rounded-md bg-accent text-accent-ink hover:opacity-90 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? 'Xuất ảnh PNG' : 'Export PNG'}</span>
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border border-hairline bg-surface p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs text-muted">
            <Sun className="w-4 h-4 text-accent" />
            <span>{lang === 'vi' ? 'Giờ Mặt Trời Thực' : 'True Apparent Solar Time'}</span>
          </div>
          <p className="font-data tabular-nums text-xl font-semibold text-ink">
            {anonymized ? '••:••' : chart.trueSolarTime.trueSolarTimeStr}
          </p>
          <p className="text-xs text-muted font-data tabular-nums">
            {lang === 'vi' ? 'Dân dụng' : 'Civil'}{' '}
            {anonymized ? '••:••' : chart.trueSolarTime.civilTimeStr} ·{' '}
            {lang === 'vi' ? 'Kinh độ' : 'Lon'}{' '}
            {chart.trueSolarTime.longitudeOffsetMin >= 0 ? '+' : ''}
            {chart.trueSolarTime.longitudeOffsetMin}m ·{' '}
            {lang === 'vi' ? 'Thời sai' : 'Solar Δ'}{' '}
            {chart.trueSolarTime.equationOfTimeMin >= 0 ? '+' : ''}
            {chart.trueSolarTime.equationOfTimeMin}m
          </p>
        </div>

        <div className="rounded-lg border border-hairline bg-surface p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs text-muted">
            <Compass className="w-4 h-4 text-accent" />
            <span>{lang === 'vi' ? 'Tiết Khí Đương Lệnh' : 'Astronomical Solar Term'}</span>
          </div>
          <p className="font-heading text-xl font-semibold text-ink">
            {lang === 'vi' ? chart.solarTermInfo.currentTermVi : chart.solarTermInfo.currentTermEn}
          </p>
          <p className="text-xs text-muted">
            {lang === 'vi'
              ? `Kế tiếp: ${chart.solarTermInfo.nextTermVi} (còn ${chart.solarTermInfo.daysToBoundary} ngày)`
              : `Next: ${chart.solarTermInfo.nextTermVi} (${chart.solarTermInfo.daysToBoundary} days)`}
          </p>
        </div>

        <div className="rounded-lg border border-hairline bg-surface p-4 space-y-1">
          <p className="text-xs text-muted">
            {lang === 'vi' ? 'Nhật Chủ & Vượng/Nhược' : 'Day Master Strength'}
          </p>
          <p className={`font-heading text-xl font-semibold ${EL_TEXT[chart.dayMaster.element]}`}>
            {chart.dayMaster.stem} · {chart.dayMaster.polarity} {chart.dayMaster.element}
          </p>
          <p className="text-xs text-muted font-data tabular-nums">
            {chart.dayMaster.strengthScore}/100 ·{' '}
            {lang === 'vi' ? chart.dayMaster.strengthLevelVi : chart.dayMaster.strengthLevelEn} ·{' '}
            {chart.dayMaster.dacLenh
              ? lang === 'vi'
                ? 'Đắc Lệnh'
                : 'Seasonally Supported'
              : lang === 'vi'
                ? 'Thất Lệnh'
                : 'Out of Season'}
          </p>
        </div>
      </section>

      {chart.warnings.length > 0 && (
        <div className="rounded-md border border-accent/50 bg-surface p-4 flex items-start gap-3 text-sm">
          <AlertTriangle className="w-4 h-4 text-accent shrink-0 mt-0.5" />
          <div className="space-y-1">
            {chart.warnings.map((w, i) => (
              <p key={i}>{lang === 'vi' ? w.vi : w.en}</p>
            ))}
          </div>
        </div>
      )}

      <section aria-label={lang === 'vi' ? 'Bảng Tứ Trụ và Tàng Can' : 'Four Pillars Table'}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {pillarsList.map(({ key, pillar }) => {
            if (!pillar) {
              return (
                <div
                  key={key}
                  className="rounded-lg border border-dashed border-hairline bg-surface/50 p-5 flex flex-col justify-center items-center text-center space-y-2"
                >
                  <p className="text-xs uppercase tracking-[0.12em] text-muted">
                    {lang === 'vi' ? 'Trụ Giờ (Ẩn)' : 'Hour Pillar (Omitted)'}
                  </p>
                  <p className="font-heading text-lg text-ink">
                    {lang === 'vi' ? 'Chế độ Tam Trụ' : 'Three Pillars Mode'}
                  </p>
                  <p className="text-xs text-muted">
                    {lang === 'vi'
                      ? 'Chưa rõ giờ sinh — hãy dùng Trình Dò Giờ Sinh ở mục Song hệ.'
                      : 'Birth time unknown — try the Rectification Wizard in Cross-System.'}
                  </p>
                </div>
              );
            }
            const isDay = key === 'day';
            return (
              <div
                key={key}
                className={`rounded-lg border p-5 space-y-4 ${
                  isDay ? 'border-accent bg-surface-elevated' : 'border-hairline bg-surface'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-muted">
                    {lang === 'vi' ? pillar.labelVi : pillar.labelEn}
                  </span>
                  <span className="font-semibold text-accent">
                    {lang === 'vi' ? pillar.tenGodVi : pillar.tenGodEn}
                  </span>
                </div>

                <div className="text-center py-2 border-y border-hairline space-y-1">
                  <p className={`font-heading text-3xl font-semibold ${EL_TEXT[pillar.stemElement]}`}>
                    {pillar.stem}
                  </p>
                  <p className="text-[11px] text-muted">
                    {pillar.stemPolarity} {pillar.stemElement}
                  </p>
                  <p
                    className={`font-heading text-2xl font-semibold pt-2 ${EL_TEXT[pillar.branchElement]}`}
                  >
                    {pillar.branch}
                  </p>
                  <p className="text-[11px] text-muted">{pillar.branchElement}</p>
                </div>

                <div className="space-y-1.5 text-xs">
                  <p className="text-[11px] text-muted font-medium">
                    {lang === 'vi' ? 'Tàng Can & Thập Thần' : 'Hidden Stems & Ten Gods'}
                  </p>
                  {pillar.hiddenStems.map((hs) => (
                    <div key={`${hs.stem}-${hs.role}`} className="flex items-center justify-between gap-2">
                      <span className={`font-medium ${EL_TEXT[hs.element]}`}>
                        {hs.stem} ({hs.element})
                      </span>
                      <span className="text-muted">
                        {lang === 'vi' ? hs.tenGodVi : hs.tenGodEn}
                      </span>
                    </div>
                  ))}
                  <p className="pt-2 border-t border-hairline text-[11px] text-muted">
                    {lang === 'vi' ? 'Nạp Âm:' : 'Na Yin:'}{' '}
                    <span className="text-ink">{pillar.napAmVi}</span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 rounded-lg border border-hairline bg-surface p-5 space-y-3">
          <h2 className="font-heading text-lg font-semibold text-ink">
            {lang === 'vi' ? 'Sơ Đồ Sinh – Khắc Ngũ Hành' : 'Five Elements Sheng–Ke Cycle'}
          </h2>
          <FiveElementsCycleSvg
            elementsBreakdown={chart.elementsBreakdown}
            dayMasterElement={chart.dayMaster.element}
            dungThan={chart.usefulGod.dungThan}
            hyThan={chart.usefulGod.hyThan}
            kyThan={chart.usefulGod.kyThan}
            lang={lang}
          />
        </div>

        <div className="lg:col-span-4 rounded-lg border border-hairline bg-surface p-5 space-y-4">
          <h2 className="font-heading text-lg font-semibold text-ink">
            {lang === 'vi' ? 'Cân Bằng Ngũ Hành (Bản Khí & Tàng Can)' : 'Five Elements Balance'}
          </h2>
          <div className="space-y-3">
            {chart.elementsBreakdown.map((item) => (
              <div key={item.element} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-semibold ${EL_TEXT[item.element]}`}>
                    {item.element} ({item.elementEn})
                  </span>
                  <span className="font-data tabular-nums text-muted">
                    {item.percentage}% ({item.score.toFixed(1)})
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-sm bg-bg overflow-hidden border border-hairline">
                  <div
                    className={`h-full transition-all duration-500 ${EL_BG[item.element]}`}
                    style={{ width: `${Math.max(4, item.percentage)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-lg border border-hairline bg-surface p-5 space-y-4">
          <div>
            <p className="text-xs text-accent font-medium">
              {lang === 'vi' ? chart.usefulGod.methodVi : chart.usefulGod.methodEn}
            </p>
            <h2 className="font-heading text-lg font-semibold text-ink mt-0.5">
              {lang === 'vi'
                ? 'Dụng Thần · Hỷ Thần · Kỵ Thần'
                : 'Useful · Favorable · Challenging'}
            </h2>
          </div>

          <dl className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-md bg-bg border border-hairline p-3">
              <dt className="text-muted">{lang === 'vi' ? 'Dụng Thần' : 'Useful'}</dt>
              <dd className="font-heading text-base font-semibold text-accent mt-1">
                {chart.usefulGod.dungThan.join(' · ')}
              </dd>
            </div>
            <div className="rounded-md bg-bg border border-hairline p-3">
              <dt className="text-muted">{lang === 'vi' ? 'Hỷ Thần' : 'Favorable'}</dt>
              <dd className="font-heading text-base font-semibold text-accent-secondary mt-1">
                {chart.usefulGod.hyThan.join(' · ')}
              </dd>
            </div>
            <div className="rounded-md bg-bg border border-hairline p-3">
              <dt className="text-muted">{lang === 'vi' ? 'Kỵ Thần' : 'Avoid'}</dt>
              <dd className="font-heading text-base font-semibold text-ink mt-1">
                {chart.usefulGod.kyThan.join(' · ')}
              </dd>
            </div>
          </dl>

          <p className="text-sm text-muted leading-relaxed">
            {lang === 'vi' ? chart.usefulGod.rationaleVi : chart.usefulGod.rationaleEn}
          </p>
        </div>
      </section>

      <section className="rounded-lg border border-hairline bg-surface p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-lg font-semibold text-ink">
              {lang === 'vi'
                ? 'Đại Vận 10 Năm & Khai Triển 10 Lưu Niên (Hình – Xung – Hợp – Hại)'
                : '10-Year Luck Pillars & Expanded Annual Pillars'}
            </h2>
            <p className="text-xs text-muted mt-0.5">
              {lang === 'vi'
                ? 'Nhấp vào một Đại Vận bất kỳ để xem 10 năm Lưu Niên tương ứng và tương tác Địa Chi với Mệnh cục gốc.'
                : 'Click any Luck Pillar to inspect its 10 Annual Pillars and Earthly Branch interactions with your natal pillars.'}
            </p>
          </div>
          <span className="text-xs font-data tabular-nums text-accent font-medium">
            {lang === 'vi' ? 'Lưu Niên' : 'Annual'} {chart.currentAnnualPillar.year}:{' '}
            {chart.currentAnnualPillar.stem} {chart.currentAnnualPillar.branch} (
            {chart.currentAnnualPillar.tenGodVi})
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {chart.luckPillars.map((lp) => {
            const isSelected = activeLuckPillar?.index === lp.index;
            const isCurrent = currentYear >= lp.startYear && currentYear <= lp.startYear + 9;
            return (
              <button
                key={lp.index}
                type="button"
                onClick={() =>
                  setSelectedLuckOverride({ signature: deterministicSignature, index: lp.index })
                }
                className={`rounded-md border p-3 text-center space-y-1 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-accent bg-surface-elevated ring-1 ring-accent'
                    : 'border-hairline bg-bg hover:border-accent/60'
                }`}
              >
                <p className="text-[11px] font-data tabular-nums text-muted">
                  {lp.startAge}–{lp.endAge}t ({lp.startYear})
                </p>
                <p className={`font-heading text-lg font-semibold ${EL_TEXT[lp.element]}`}>
                  {lp.stem} {lp.branch}
                </p>
                <p className="text-[11px] text-muted">{lp.tenGodVi}</p>
                {isCurrent && (
                  <span className="inline-block text-[10px] font-semibold text-accent">
                    {lang === 'vi' ? 'Đương vận' : 'Current'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeLuckPillar && expandedAnnuals.length > 0 && (
          <div className="rounded-lg border border-hairline bg-bg p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-ink inline-flex items-center gap-1.5">
                <ChevronDown className="w-4 h-4 text-accent" />
                {lang === 'vi'
                  ? `10 Lưu Niên thuộc Đại Vận ${activeLuckPillar.stem} ${activeLuckPillar.branch} (${activeLuckPillar.startYear}–${activeLuckPillar.startYear + 9})`
                  : `10 Annual Pillars in Luck Pillar ${activeLuckPillar.stem} ${activeLuckPillar.branch} (${activeLuckPillar.startYear}–${activeLuckPillar.startYear + 9})`}
              </span>
              <span className="text-muted">
                {activeLuckPillar.startAge}–{activeLuckPillar.endAge}{' '}
                {lang === 'vi' ? 'tuổi' : 'yrs'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {expandedAnnuals.map((ann) => {
                const isNow = ann.year === currentYear;
                return (
                  <div
                    key={ann.year}
                    className={`rounded-md border p-2.5 space-y-1.5 ${
                      isNow
                        ? 'border-accent bg-surface-elevated'
                        : 'border-hairline bg-surface'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-data tabular-nums text-muted">
                      <span className={isNow ? 'text-accent font-semibold' : ''}>{ann.year}</span>
                      <span>{ann.age}t</span>
                    </div>
                    <p className={`font-heading text-base font-semibold ${EL_TEXT[ann.element]}`}>
                      {ann.stem} {ann.branch}
                    </p>
                    <p className="text-[11px] text-muted">
                      {lang === 'vi' ? ann.tenGodVi : ann.tenGodEn}
                    </p>
                    {ann.interactions.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {ann.interactions.slice(0, 2).map((badge, idx) => (
                          <span
                            key={idx}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                              badge.tone === 'harmonious'
                                ? 'border-el-wood/50 text-el-wood bg-el-wood/10'
                                : 'border-el-fire/50 text-el-fire bg-el-fire/10'
                            }`}
                          >
                            {lang === 'vi'
                              ? `${badge.labelVi} (${badge.matchedPillarVi})`
                              : `${badge.labelEn} (${badge.matchedPillarEn})`}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-hairline bg-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-heading font-semibold text-ink inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent" />
            <span>{lang === 'vi' ? 'Luận giải Bát Tự cùng Trợ lý Minh Kính' : 'Discuss BaZi with Minh Kính Assistant'}</span>
          </p>
          <p className="text-xs text-muted">
            {lang === 'vi'
              ? 'Mở khung Trợ lý bên phải để hỏi sâu về Nhật Chủ, Dụng Thần và Đại Vận hiện tại.'
              : 'Open the sidepanel to explore your Day Master, Useful God, and current Luck Pillar.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => askAssistant(undefined, 'bat_tu')}
          className="px-4 py-2 text-xs font-medium rounded-md bg-accent text-accent-ink hover:opacity-90 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{lang === 'vi' ? 'Mở Trợ lý Minh Kính' : 'Open Assistant'}</span>
        </button>
      </section>
    </div>
  );
}
