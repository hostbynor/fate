'use client';

import React, { useMemo, useState } from 'react';
import { Check, Clock, Compass, Shuffle, Sparkles } from 'lucide-react';
import { useAppContext } from './AppContext.tsx';
import { useAssistant, useRegisterReadingContext } from './AssistantContext.tsx';
import { calculateZiWeiChart } from '../engines/ziwei.ts';
import { calculateBaZiChart } from '../engines/bazi.ts';
import { calculateWesternChart } from '../engines/western.ts';
import {
  drawTarotSpread,
  drawTarotSpreadDeterministic,
  linkTarotToNatalChart,
} from '../engines/tarot.ts';
import {
  RECTIFICATION_QUESTIONS,
  scoreRectificationAnswers,
} from '../engines/rectification.ts';

type ComparisonMode = 'tuvi_bazi' | 'tarot_transit';

export function CrossSystemView() {
  const { lang, activeProfile, setActiveProfile } = useAppContext();
  const { askAssistant } = useAssistant();
  const [mode, setMode] = useState<ComparisonMode>('tuvi_bazi');
  const [sampleTarot, setSampleTarot] = useState(() => drawTarotSpreadDeterministic('three_card'));
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [appliedHourMsg, setAppliedHourMsg] = useState<string | null>(null);

  const ziWei = useMemo(
    () =>
      calculateZiWeiChart(activeProfile, {
        school: 'nam_phai',
        leapMonthMode: 'split_15',
        lateZiMode: 'next_day',
        lunarTimezone: 7,
      }),
    [activeProfile],
  );
  const baZi = useMemo(() => calculateBaZiChart(activeProfile), [activeProfile]);
  const western = useMemo(() => calculateWesternChart(activeProfile, 'placidus'), [activeProfile]);
  const tarotLinks = useMemo(
    () => linkTarotToNatalChart(sampleTarot, western),
    [sampleTarot, western],
  );

  const lifePalace = useMemo(
    () => ziWei.palaces.find((p) => p.isLifePalace) ?? ziWei.palaces[0],
    [ziWei.palaces],
  );

  const answeredCount = Object.keys(answers).length;
  const rectificationResults = useMemo(() => scoreRectificationAnswers(answers), [answers]);

  const deterministicSignature = useMemo(() => {
    if (mode === 'tuvi_bazi') {
      return `cross|tuvi_bazi|${activeProfile.birthDate}|${activeProfile.birthTime ?? 'unknown'}|${activeProfile.gender}`;
    }
    const cardIds = sampleTarot.map((d) => `${d.card.id}:${d.isReversed ? 'R' : 'U'}`).join(',');
    return `cross|tarot_transit|${activeProfile.birthDate}|${cardIds}`;
  }, [activeProfile, mode, sampleTarot]);

  const chartSummary = useMemo(() => {
    if (mode === 'tuvi_bazi') {
      const lifeMajors =
        lifePalace.stars
          .filter((s) => s.category === 'major')
          .map((s) => s.nameVi)
          .join(', ') || 'Vô Chính Diệu';
      return [
        `[TỬ VI ĐẨU SỐ — UTC+7]`,
        `Bản mệnh: ${ziWei.napAmVi} · Cục: ${ziWei.cucNameVi} · Cung Mệnh (${lifePalace.stemName} ${lifePalace.branchName}): ${lifeMajors}`,
        `Tứ Hóa năm sinh: ${ziWei.birthYearMutagens.map((m) => `${m.mutagen} ${m.starName} (${m.palaceNameVi})`).join(' | ')}`,
        ``,
        `[BÁT TỰ TỨ TRỤ — GIỜ MẶT TRỜI THỰC ${baZi.trueSolarTime.trueSolarTimeStr}]`,
        `Tứ Trụ: ${baZi.pillars.year.stem} ${baZi.pillars.year.branch} · ${baZi.pillars.month.stem} ${baZi.pillars.month.branch} · ${baZi.pillars.day.stem} ${baZi.pillars.day.branch} · ${baZi.pillars.hour ? `${baZi.pillars.hour.stem} ${baZi.pillars.hour.branch}` : 'Tam Trụ'}`,
        `Nhật Chủ: ${baZi.dayMaster.stem} (${baZi.dayMaster.element}, ${baZi.dayMaster.strengthScore}/100 — ${baZi.dayMaster.strengthLevelVi})`,
        `Dụng Thần: ${baZi.usefulGod.dungThan.join(', ')} · Hỷ Thần: ${baZi.usefulGod.hyThan.join(', ')} · Kỵ Thần: ${baZi.usefulGod.kyThan.join(', ')}`,
      ].join('\n');
    }

    return [
      `[TAROT 3 LÁ RWS]`,
      ...sampleTarot.map(
        (d) =>
          `- ${d.positionNameVi}: ${d.card.nameVi} (${d.isReversed ? 'Ngược' : 'Xuôi'}) · Golden Dawn: ${d.card.astrologyCorrespVi}`,
      ),
      ``,
      `[LIÊN KẾT BẢN ĐỒ SAO & LIVE TRANSIT]`,
      ...tarotLinks.map((l) => `- ${l.bridgeNoteVi}`),
      `Transit hiện tại: ${western.transits.map((t) => `${t.nameVi} tại ${t.signVi} ${t.formattedDegree}`).join(' | ')}`,
    ].join('\n');
  }, [baZi, lifePalace, mode, sampleTarot, tarotLinks, western.transits, ziWei]);

  useRegisterReadingContext({
    system: 'cross_system',
    labelVi: mode === 'tuvi_bazi' ? 'Song Hệ · Tử Vi × Bát Tự' : 'Song Hệ · Tarot × Transit',
    labelEn: mode === 'tuvi_bazi' ? 'Cross-System · Zi Wei × BaZi' : 'Cross-System · Tarot × Transits',
    school: mode,
    deterministicSignature,
    chartSummary,
    entities:
      mode === 'tuvi_bazi'
        ? [baZi.dayMaster.element, ...baZi.usefulGod.dungThan]
        : sampleTarot.map((d) => d.card.nameEn),
    suggestedQuestionsVi:
      mode === 'tuvi_bazi'
        ? [
            'Chỉ ra những điểm đồng quy nổi bật nhất giữa Lá số Tử Vi và Bát Tự của tôi',
            'Những khác biệt thú vị giữa hai hệ thống và cách hiểu bổ trợ cho nhau',
          ]
        : [
            'Tổng hợp thông điệp giao thoa giữa 3 lá Tarot và các hành tinh Transit hiện tại',
            'Chủ đề lớn nào đang mở ra trong tháng này theo cả Tarot và Chiêm tinh?',
          ],
    suggestedQuestionsEn:
      mode === 'tuvi_bazi'
        ? [
            'Highlight the strongest convergence points between my Zi Wei and BaZi charts',
            'Where do the two systems complement or nuance each other?',
          ]
        : [
            'Synthesize the overlap between these 3 Tarot cards and current Live Transits',
            'What core theme stands out over the next few weeks?',
          ],
  });

  const applyCandidateTime = (repTime: string, branchName: string) => {
    setActiveProfile({
      ...activeProfile,
      birthTimeKnown: true,
      birthTime: repTime,
    });
    setAppliedHourMsg(
      lang === 'vi'
        ? `Đã áp dụng giờ ${branchName} (${repTime}) vào Hồ sơ Sinh cho cả 5 bộ môn.`
        : `Applied Hour of ${branchName} (${repTime}) to your Unified Birth Profile.`,
    );
  };

  return (
    <div className="space-y-12">
      <header className="pb-6 border-b border-hairline">
        <p className="text-xs uppercase tracking-[0.14em] text-accent font-medium">
          {lang === 'vi' ? 'Liên Hệ Thống · Hội Tụ Đông – Tây' : 'Cross-System Convergence & Rectification'}
        </p>
        <h1 className="font-heading text-3xl sm:text-4xl font-semibold text-ink mt-1">
          {lang === 'vi' ? 'Soi Chiếu Song Hệ & Trình Dò Giờ Sinh' : 'Dual-System Mirror & Birth Hour Rectification'}
        </h1>
        <p className="text-sm text-muted mt-2 max-w-2xl">
          {lang === 'vi'
            ? 'Đối chiếu trực tiếp điểm giao thoa giữa Tử Vi × Bát Tự hoặc Tarot × Transit, và ước lượng khung giờ sinh qua bộ 16 câu hỏi thực nghiệm.'
            : 'Cross-examine convergence between Zi Wei × BaZi or Tarot × Live Transits, and estimate an uncertain birth hour with 16 structured questions.'}
        </p>
      </header>

      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-md border border-hairline bg-surface p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode('tuvi_bazi')}
              className={`px-4 py-2 rounded font-medium cursor-pointer transition-colors ${
                mode === 'tuvi_bazi' ? 'bg-accent text-accent-ink' : 'text-muted hover:text-ink'
              }`}
            >
              {lang === 'vi' ? 'Tử Vi × Bát Tự' : 'Zi Wei × BaZi'}
            </button>
            <button
              type="button"
              onClick={() => setMode('tarot_transit')}
              className={`px-4 py-2 rounded font-medium cursor-pointer transition-colors ${
                mode === 'tarot_transit' ? 'bg-accent text-accent-ink' : 'text-muted hover:text-ink'
              }`}
            >
              {lang === 'vi' ? 'Tarot × Live Transit' : 'Tarot × Live Transits'}
            </button>
          </div>

          {mode === 'tarot_transit' && (
            <button
              type="button"
              onClick={() => setSampleTarot(drawTarotSpread('three_card', true))}
              className="px-3.5 py-2 text-xs font-medium rounded-md border border-hairline bg-surface hover:bg-surface-elevated inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5 text-accent" />
              <span>{lang === 'vi' ? 'Rút lại 3 lá đối chiếu' : 'Redraw 3 Bridge Cards'}</span>
            </button>
          )}
        </div>

        {mode === 'tuvi_bazi' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-lg border border-hairline bg-surface p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs text-accent font-medium">
                <Compass className="w-4 h-4" />
                <span>{lang === 'vi' ? 'Trục Tử Vi Đẩu Số (UTC+7)' : 'Zi Wei Dou Shu Axis'}</span>
              </div>
              <h2 className="font-heading text-xl font-semibold text-ink">
                {ziWei.cucNameVi} · {ziWei.napAmVi}
              </h2>
              <p className="text-sm text-muted">
                {lang === 'vi' ? 'Chính tinh cung Mệnh:' : 'Life Palace Major Stars:'}{' '}
                <strong className="text-ink font-medium">
                  {lifePalace.stars
                    .filter((s) => s.category === 'major')
                    .map((s) => s.nameVi)
                    .join(', ') || 'Vô Chính Diệu'}
                </strong>
              </p>
              <ul className="text-xs text-muted space-y-1 pt-2 border-t border-hairline">
                {ziWei.birthYearMutagens.map((m) => (
                  <li key={m.mutagen}>
                    <strong className="text-ink">{m.mutagen}:</strong> {m.starName} ({m.palaceNameVi})
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-hairline bg-surface p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs text-accent font-medium">
                <Compass className="w-4 h-4" />
                <span>{lang === 'vi' ? 'Trục Bát Tự Tứ Trụ (Giờ Mặt Trời Thực)' : 'BaZi Four Pillars Axis'}</span>
              </div>
              <h2 className="font-heading text-xl font-semibold text-ink">
                {lang === 'vi' ? 'Nhật Chủ' : 'Day Master'} {baZi.dayMaster.stem} ({baZi.dayMaster.element})
              </h2>
              <p className="text-sm text-muted">
                {lang === 'vi' ? 'Cường độ:' : 'Strength:'}{' '}
                <strong className="text-ink font-medium font-data tabular-nums">
                  {baZi.dayMaster.strengthScore}/100 ({lang === 'vi' ? baZi.dayMaster.strengthLevelVi : baZi.dayMaster.strengthLevelEn})
                </strong>
              </p>
              <div className="text-xs text-muted space-y-1 pt-2 border-t border-hairline">
                <p>
                  <strong className="text-ink">{lang === 'vi' ? 'Dụng Thần:' : 'Useful God:'}</strong>{' '}
                  {baZi.usefulGod.dungThan.join(', ')} ·{' '}
                  <strong className="text-ink">{lang === 'vi' ? 'Hỷ Thần:' : 'Favorable:'}</strong>{' '}
                  {baZi.usefulGod.hyThan.join(', ')}
                </p>
                <p>
                  <strong className="text-ink">{lang === 'vi' ? 'Kỵ Thần:' : 'Avoid:'}</strong>{' '}
                  {baZi.usefulGod.kyThan.join(', ')}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-lg border border-hairline bg-surface p-5 space-y-3">
              <h2 className="font-heading text-lg font-semibold text-ink">
                {lang === 'vi' ? '3 Lá Tarot Hiện Tại & Tương Ứng Golden Dawn' : '3 Drawn Tarot Cards & Golden Dawn'}
              </h2>
              <ul className="space-y-2.5 text-xs">
                {sampleTarot.map((d, idx) => (
                  <li key={d.card.id} className="rounded-md bg-bg border border-hairline p-3 space-y-1">
                    <p className="font-medium text-ink">
                      {idx + 1}. {lang === 'vi' ? d.positionNameVi : d.positionNameEn}:{' '}
                      <span className="text-accent">
                        {lang === 'vi' ? d.card.nameVi : d.card.nameEn} ({d.isReversed ? 'R' : 'U'})
                      </span>
                    </p>
                    <p className="text-muted">
                      {lang === 'vi' ? tarotLinks[idx]?.bridgeNoteVi : tarotLinks[idx]?.bridgeNoteEn}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-hairline bg-surface p-5 space-y-3">
              <h2 className="font-heading text-lg font-semibold text-ink">
                {lang === 'vi' ? 'Transit Bầu Trời Hiện Tại' : 'Live Sky Transits'}
              </h2>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {western.transits.map((t) => (
                  <div key={t.id} className="rounded-md bg-bg border border-hairline p-2.5 flex justify-between">
                    <span className="text-ink font-medium">
                      {t.symbol} {lang === 'vi' ? t.nameVi : t.nameEn}
                    </span>
                    <span className="font-data tabular-nums text-muted">
                      {lang === 'vi' ? t.signVi : t.signEn} {t.formattedDegree}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="rounded-lg border border-hairline bg-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-heading font-semibold text-ink inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" />
              <span>
                {lang === 'vi'
                  ? 'Đối chiếu song hệ cùng Trợ lý Minh Kính'
                  : 'Synthesize Both Systems with Minh Kính Assistant'}
              </span>
            </p>
            <p className="text-xs text-muted">
              {lang === 'vi'
                ? 'Mở Trợ lý bên phải để tổng hợp điểm hội tụ giữa hai hệ thống đang so sánh.'
                : 'Open the sidepanel to explore convergence points between the two active systems.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => askAssistant(undefined, 'cross_system')}
            className="px-4 py-2 text-xs font-medium rounded-md bg-accent text-accent-ink hover:opacity-90 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{lang === 'vi' ? 'Mở Trợ lý Minh Kính' : 'Open Assistant'}</span>
          </button>
        </div>
      </section>

      <section
        id="rectification"
        aria-label={lang === 'vi' ? 'Trình Dò Giờ Sinh 16 Câu Hỏi' : '16-Question Birth Hour Rectification'}
        className="pt-8 border-t border-hairline space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-accent font-medium">
              {lang === 'vi' ? 'Trình Dò Giờ Sinh (16 Câu Hỏi)' : 'Birth Hour Rectification Wizard (16 Questions)'}
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-semibold text-ink mt-1">
              {lang === 'vi' ? 'Ước Lượng Khung Giờ Sinh Khả Dĩ' : 'Estimate Probable 2-Hour Birth Branch'}
            </h2>
            <p className="text-sm text-muted mt-1">
              {lang === 'vi'
                ? 'Trả lời càng nhiều câu hỏi, hệ thống càng thu hẹp chính xác 3 khung giờ Địa Chi phù hợp nhất để bạn thử lập lá số.'
                : 'Answer as many questions as possible to narrow down your top 3 candidate Earthly Branch birth windows.'}
            </p>
          </div>
          <span className="text-xs font-data tabular-nums text-muted shrink-0">
            {answeredCount}/{RECTIFICATION_QUESTIONS.length} {lang === 'vi' ? 'đã trả lời' : 'answered'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {RECTIFICATION_QUESTIONS.map((q, idx) => (
            <div key={q.id} className="rounded-lg border border-hairline bg-surface p-4 space-y-3">
              <div>
                <p className="text-[11px] text-accent font-medium">
                  {idx + 1}. {lang === 'vi' ? q.categoryVi : q.categoryEn}
                </p>
                <p className="text-sm font-medium text-ink mt-0.5">
                  {lang === 'vi' ? q.questionVi : q.questionEn}
                </p>
              </div>
              <div className="space-y-1.5">
                {q.options.map((opt) => {
                  const selected = answers[q.id] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                      className={`w-full text-left px-3 py-2 text-xs rounded-md border transition-colors cursor-pointer ${
                        selected
                          ? 'border-accent bg-accent text-accent-ink font-medium'
                          : 'border-hairline bg-bg text-ink hover:border-accent/50'
                      }`}
                    >
                      {lang === 'vi' ? opt.labelVi : opt.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-hairline bg-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-accent" />
            <h3 className="font-heading text-lg font-semibold text-ink">
              {lang === 'vi' ? 'Top 3 Khung Giờ Sinh Gợi Ý' : 'Top 3 Candidate Birth Windows'}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {rectificationResults.slice(0, 3).map((cand, idx) => (
              <div
                key={cand.branchIndex}
                className={`rounded-md border p-4 flex flex-col justify-between gap-3 ${
                  idx === 0 ? 'border-accent bg-bg' : 'border-hairline bg-bg/60'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-accent">
                      #{idx + 1} · {lang === 'vi' ? `Giờ ${cand.branchName}` : `${cand.branchName} Hour`}
                    </span>
                    <span className="font-data tabular-nums text-muted">{cand.confidencePct}%</span>
                  </div>
                  <p className="font-data tabular-nums text-base font-semibold text-ink">
                    {cand.timeRange}
                  </p>
                  <p className="text-xs text-muted leading-relaxed">
                    {lang === 'vi' ? cand.traitsVi : cand.traitsEn}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => applyCandidateTime(cand.representativeTime, cand.branchName)}
                  className="w-full py-2 px-3 text-xs font-medium rounded-md border border-hairline bg-surface hover:border-accent text-ink cursor-pointer"
                >
                  {lang === 'vi'
                    ? `Áp dụng ${cand.representativeTime} vào Hồ sơ`
                    : `Apply ${cand.representativeTime} to Profile`}
                </button>
              </div>
            ))}
          </div>

          {appliedHourMsg && (
            <p className="text-xs text-accent inline-flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              <span>{appliedHourMsg}</span>
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
