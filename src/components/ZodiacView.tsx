'use client';

import React, { useMemo, useState } from 'react';
import { Compass, HeartHandshake, Sparkles } from 'lucide-react';
import { useAppContext } from './AppContext.tsx';
import { useAssistant, useRegisterReadingContext } from './AssistantContext.tsx';
import { SelectField } from './ui/SelectField.tsx';
import { ZodiacEmblemSvg } from './zodiac/ZodiacEmblemSvg.tsx';
import { CompatibilityGauge } from './zodiac/CompatibilityGauge.tsx';
import {
  computeZodiacCompatibility,
  getDailyGuidanceForSign,
  getZodiacSignFromBirthDate,
  ZODIAC_PROFILES,
} from '../engines/zodiac.ts';

export function ZodiacView() {
  const { lang, activeProfile } = useAppContext();
  const { askAssistant } = useAssistant();

  const profileSign = useMemo(
    () => getZodiacSignFromBirthDate(activeProfile.birthDate),
    [activeProfile.birthDate],
  );

  const [selectedOverrideId, setSelectedOverrideId] = useState<string | null>(null);
  const [partnerId, setPartnerId] = useState<string>('libra');

  const selectedId = selectedOverrideId ?? profileSign.id;
  const setSelectedId = (id: string) => setSelectedOverrideId(id);

  const sign = useMemo(
    () => ZODIAC_PROFILES.find((z) => z.id === selectedId) ?? profileSign,
    [profileSign, selectedId],
  );

  const guidance = useMemo(() => getDailyGuidanceForSign(sign), [sign]);
  const compat = useMemo(
    () => computeZodiacCompatibility(sign.id, partnerId),
    [sign.id, partnerId],
  );

  const deterministicSignature = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return `zodiac|${sign.id}|${partnerId}|${today}`;
  }, [sign.id, partnerId]);

  const chartSummary = useMemo(() => {
    return [
      `Cung Hoàng Đạo: ${sign.nameVi} (${sign.nameEn}) · ${sign.dateRangeVi}`,
      `Nguyên tố: ${sign.elementVi} (${sign.elementEn}) · Phẩm chất: ${sign.modalityVi} · Chủ tinh: ${sign.rulerVi}`,
      `Phẩm chất cốt lõi: ${sign.traitsVi.join(', ')}`,
      `Chủ đề tuần: ${sign.weeklyThemeVi}`,
      `Thông điệp ngày hôm nay: ${guidance.dailyVi}`,
      `Tương hợp đang so sánh: ${compat.signA.nameVi} × ${compat.signB.nameVi} (${compat.aspectVi} — ${compat.harmonyLevelVi}, điểm tổng ${compat.overallScore}%)`,
    ].join('\n');
  }, [compat, guidance, sign]);

  useRegisterReadingContext({
    system: 'zodiac',
    labelVi: `Hoàng Đạo · ${sign.nameVi}`,
    labelEn: `Zodiac · ${sign.nameEn}`,
    school: 'western_zodiac',
    deterministicSignature,
    chartSummary,
    entities: [sign.nameEn, sign.nameVi, compat.signB.nameEn],
    suggestedQuestionsVi: [
      `Phân tích chiều sâu tâm lý của cung ${sign.nameVi} trong giai đoạn hiện tại`,
      `Cách giao tiếp hài hòa giữa ${compat.signA.nameVi} và ${compat.signB.nameVi}`,
      `Lời khuyên phát huy nguyên tố ${sign.elementVi} trong công việc`,
    ],
    suggestedQuestionsEn: [
      `Explore psychological strengths and blind spots of ${sign.nameEn}`,
      `How ${compat.signA.nameEn} and ${compat.signB.nameEn} can communicate best`,
      `Practical ways to channel ${sign.elementEn} energy this week`,
    ],
  });

  return (
    <div className="space-y-8">
      <header className="pb-6 border-b border-hairline">
        <p className="text-xs uppercase tracking-[0.14em] text-accent font-medium">
          {lang === 'vi'
            ? 'Cung Hoàng Đạo · Xem Nhanh Không Cần Giờ Sinh'
            : 'Sun Sign Zodiac · No Birth Time Required'}
        </p>
        <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-ink mt-1">
          {lang === 'vi'
            ? '12 Cung Hoàng Đạo, Thông Điệp & Chỉ Số Tương Hợp'
            : '12 Zodiac Archetypes, Reflection & Compatibility'}
        </h1>
        <p className="text-sm text-muted mt-2 max-w-2xl">
          {lang === 'vi'
            ? `Tự động nhận diện cung Mặt Trời ${profileSign.nameVi} từ ngày sinh hồ sơ, hoặc chọn bất kỳ cung nào để xem thông điệp ngày/tuần và đo lường độ tương hợp.`
            : `Auto-synced to your profile Sun sign (${profileSign.nameEn}), or select any sign below for daily reflections and multi-axis compatibility.`}
        </p>
      </header>

      <section aria-label={lang === 'vi' ? 'Chọn 12 Cung Hoàng Đạo' : 'Select a Zodiac Sign'}>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
          {ZODIAC_PROFILES.map((z) => {
            const isSelected = z.id === sign.id;
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => setSelectedId(z.id)}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer flex flex-col gap-1.5 ${
                  isSelected
                    ? 'border-accent bg-surface-elevated'
                    : 'border-hairline bg-surface hover:border-accent/50'
                }`}
              >
                <ZodiacEmblemSvg
                  signId={z.id}
                  elementEn={z.elementEn}
                  size={34}
                  active={isSelected}
                />
                <div>
                  <p className="font-heading text-sm font-semibold text-ink leading-tight">
                    {lang === 'vi' ? z.nameVi : z.nameEn}
                  </p>
                  <p className="text-[11px] font-data tabular-nums text-muted mt-0.5">
                    {z.dateRangeVi}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-lg border border-hairline bg-surface p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-hairline">
            <div className="flex items-center gap-3.5">
              <ZodiacEmblemSvg
                signId={sign.id}
                elementEn={sign.elementEn}
                size={48}
                active
              />
              <div>
                <p className="text-xs text-muted">
                  {lang === 'vi' ? sign.elementVi : sign.elementEn} ·{' '}
                  {lang === 'vi' ? sign.modalityVi : sign.modalityEn} ·{' '}
                  {lang === 'vi' ? `Chủ tinh ${sign.rulerVi}` : `Ruled by ${sign.rulerEn}`}
                </p>
                <h2 className="font-heading text-3xl font-semibold text-ink mt-0.5">
                  {lang === 'vi' ? sign.nameVi : sign.nameEn}
                </h2>
              </div>
            </div>
            <span className="text-xs font-data tabular-nums text-accent shrink-0">
              {sign.dateRangeVi}
            </span>
          </div>

          <div className="space-y-4">
            <div className="rounded-md bg-bg border border-hairline p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-medium text-accent">
                <Sparkles className="w-4 h-4" />
                <span>
                  {lang === 'vi' ? 'Thông điệp chiêm nghiệm hôm nay' : "Today's Contemplative Focus"}
                </span>
              </div>
              <p className="text-sm text-ink leading-relaxed">
                {lang === 'vi' ? guidance.dailyVi : guidance.dailyEn}
              </p>
            </div>

            <div className="rounded-md bg-bg border border-hairline p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-medium text-accent-secondary">
                <Compass className="w-4 h-4" />
                <span>{lang === 'vi' ? 'Nhịp điệu tuần này' : 'Weekly Rhythm'}</span>
              </div>
              <p className="text-sm text-ink leading-relaxed">
                {lang === 'vi' ? guidance.weeklyVi : guidance.weeklyEn}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <p className="text-xs font-medium text-muted mb-2">
                  {lang === 'vi' ? 'Phẩm chất cốt lõi' : 'Core Qualities'}
                </p>
                <ul className="space-y-1 text-sm text-ink">
                  {(lang === 'vi' ? sign.traitsVi : sign.traitsEn).map((trait) => (
                    <li key={trait}>· {trait}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-medium text-muted mb-2">
                  {lang === 'vi' ? 'Chủ đề chiêm nghiệm tuần' : 'Weekly Theme'}
                </p>
                <p className="text-sm text-ink leading-relaxed">
                  {lang === 'vi' ? sign.weeklyThemeVi : sign.weeklyThemeEn}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-lg border border-hairline bg-surface p-6 space-y-4">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-accent" />
            <h2 className="font-heading text-xl font-semibold text-ink">
              {lang === 'vi' ? 'Soi Tương Hợp Hai Cung' : 'Two-Sign Compatibility'}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="compat-a" className="block text-xs text-muted mb-1">
                {lang === 'vi' ? 'Cung thứ nhất' : 'First Sign'}
              </label>
              <SelectField
                id="compat-a"
                size="md"
                value={sign.id}
                onChange={setSelectedId}
                options={ZODIAC_PROFILES.map((z) => ({
                  value: z.id,
                  label: lang === 'vi' ? z.nameVi : z.nameEn,
                }))}
              />
            </div>
            <div>
              <label htmlFor="compat-b" className="block text-xs text-muted mb-1">
                {lang === 'vi' ? 'Cung thứ hai' : 'Second Sign'}
              </label>
              <SelectField
                id="compat-b"
                size="md"
                value={partnerId}
                onChange={setPartnerId}
                options={ZODIAC_PROFILES.map((z) => ({
                  value: z.id,
                  label: lang === 'vi' ? z.nameVi : z.nameEn,
                }))}
              />
            </div>
          </div>

          <CompatibilityGauge
            result={compat}
            lang={lang}
          />

          <div className="rounded-md bg-bg border border-hairline p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-accent font-semibold">
                {lang === 'vi' ? compat.aspectVi : compat.aspectEn}
              </span>
              <span className="text-accent-secondary font-medium">
                {lang === 'vi' ? compat.harmonyLevelVi : compat.harmonyLevelEn}
              </span>
            </div>
            <p className="text-sm text-ink leading-relaxed">
              {lang === 'vi' ? compat.summaryVi : compat.summaryEn}
            </p>
            <p className="text-xs text-muted leading-relaxed pt-2 border-t border-hairline">
              <strong className="text-ink font-medium">
                {lang === 'vi' ? 'Gợi ý đồng hành: ' : 'Constructive cue: '}
              </strong>
              {lang === 'vi' ? compat.adviceVi : compat.adviceEn}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-hairline bg-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-heading font-semibold text-ink inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent" />
            <span>
              {lang === 'vi'
                ? `Hỏi Trợ lý về cung ${sign.nameVi} & độ tương hợp`
                : `Ask Assistant about ${sign.nameEn} & Compatibility`}
            </span>
          </p>
          <p className="text-xs text-muted">
            {lang === 'vi'
              ? 'Mở Trợ lý Minh Kính bên phải để khám phá chiều sâu tâm lý và lời khuyên giao tiếp.'
              : 'Open the sidepanel to explore psychological depth and communication cues.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => askAssistant(undefined, 'zodiac')}
          className="px-4 py-2 text-xs font-medium rounded-md bg-accent text-accent-ink hover:opacity-90 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{lang === 'vi' ? 'Mở Trợ lý Minh Kính' : 'Open Assistant'}</span>
        </button>
      </section>
    </div>
  );
}
