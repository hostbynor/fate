'use client';

import React, { useState } from 'react';
import { Award, Compass, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAssistant } from '../AssistantContext.tsx';
import type { Language, ZiWeiChart, ZiWeiMutagen, ZiWeiPalace } from '../../engines/types.ts';

interface ZiWeiInsightPanelProps {
  chart: ZiWeiChart;
  selectedPalace: ZiWeiPalace;
  lang: Language;
  activeTransform: ZiWeiMutagen | null;
  onActiveTransformChange: (mutagen: ZiWeiMutagen | null) => void;
  onSelectBranch: (branchIndex: number) => void;
}

const MUTAGEN_DOT: Record<ZiWeiMutagen, string> = {
  'Hóa Lộc': '#2D6A56',
  'Hóa Quyền': '#9A6324',
  'Hóa Khoa': '#2E5D8A',
  'Hóa Kỵ': '#9A3A3A',
};

export function ZiWeiInsightPanel({
  chart,
  selectedPalace,
  lang,
  activeTransform,
  onActiveTransformChange,
  onSelectBranch,
}: ZiWeiInsightPanelProps) {
  const [tab, setTab] = useState<'palace' | 'patterns'>('palace');
  const { askAssistant } = useAssistant();

  const sanFangPalaces = selectedPalace.sanFangSiZheng
    .map((b) => chart.palaces.find((p) => p.branchIndex === b))
    .filter((p): p is ZiWeiPalace => Boolean(p));

  return (
    <aside className="rounded-lg border border-hairline bg-surface flex flex-col overflow-hidden min-w-0">
      <div className="grid grid-cols-2 border-b border-hairline bg-bg/60 text-xs">
        <button
          type="button"
          onClick={() => setTab('palace')}
          className={`relative py-2.5 px-2 font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors min-w-0 truncate ${
            tab === 'palace' ? 'text-ink bg-surface' : 'text-muted hover:text-ink'
          }`}
        >
          <Compass className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{lang === 'vi' ? 'Cung & Hóa' : 'Palace & Si Hua'}</span>
          {tab === 'palace' && (
            <motion.span
              layoutId="ziwei-insight-tab-indicator"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute bottom-0 inset-x-0 h-0.5 bg-accent"
            />
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab('patterns')}
          className={`relative py-2.5 px-2 font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors min-w-0 truncate ${
            tab === 'patterns' ? 'text-ink bg-surface' : 'text-muted hover:text-ink'
          }`}
        >
          <Award className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {lang === 'vi' ? `Cách Cục (${chart.patterns.length})` : `Patterns (${chart.patterns.length})`}
          </span>
          {tab === 'patterns' && (
            <motion.span
              layoutId="ziwei-insight-tab-indicator"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute bottom-0 inset-x-0 h-0.5 bg-accent"
            />
          )}
        </button>
      </div>

      <div className="min-w-0 overflow-hidden p-3.5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="space-y-3.5"
          >
        {tab === 'palace' && (
          <>
            <div className="pb-3 border-b border-hairline">
              <p className="text-[11px] uppercase tracking-wider text-accent font-medium">
                {selectedPalace.stemName} {selectedPalace.branchName} · {lang === 'vi' ? 'Đại Hạn' : 'Major'}{' '}
                {selectedPalace.majorLimitStart}–{selectedPalace.majorLimitEnd}
              </p>
              <h3 className="font-heading text-xl font-semibold text-ink mt-0.5">
                {lang === 'vi' ? `Cung ${selectedPalace.palaceNameVi}` : `${selectedPalace.palaceNameEn} Palace`}
              </h3>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {sanFangPalaces.map((sp, i) => (
                  <button
                    key={sp.branchIndex}
                    type="button"
                    onClick={() => onSelectBranch(sp.branchIndex)}
                    className={`text-[11px] px-2 py-0.5 rounded border cursor-pointer ${
                      sp.branchIndex === selectedPalace.branchIndex
                        ? 'border-ink bg-ink text-bg dark:border-accent dark:bg-accent dark:text-accent-ink font-medium'
                        : 'border-hairline bg-bg text-muted hover:text-ink'
                    }`}
                  >
                    {i === 0 ? (lang === 'vi' ? 'Bản cung' : 'Self') : i === 1 ? (lang === 'vi' ? 'Đối cung' : 'Opp') : (lang === 'vi' ? 'Tam hợp' : 'Trine')}: {lang === 'vi' ? sp.palaceNameVi : sp.palaceNameEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-ink">
                {lang === 'vi'
                  ? `Phi Hóa Tứ Hóa từ Can ${selectedPalace.stemName}`
                  : `Flying Four Mutagens from ${selectedPalace.stemName}`}
              </h4>
              <div className="space-y-1.5">
                {selectedPalace.flyingMutagens.map((fm) => {
                  const isActive = activeTransform === fm.mutagen;
                  return (
                    <button
                      key={fm.mutagen}
                      type="button"
                      onMouseEnter={() => onActiveTransformChange(fm.mutagen)}
                      onMouseLeave={() => onActiveTransformChange(null)}
                      onFocus={() => onActiveTransformChange(fm.mutagen)}
                      onBlur={() => onActiveTransformChange(null)}
                      onClick={() => {
                        onActiveTransformChange(isActive ? null : fm.mutagen);
                        onSelectBranch(fm.targetBranchIndex);
                      }}
                      className={`w-full text-left flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border text-xs cursor-pointer transition-colors min-w-0 ${
                        isActive
                          ? 'border-accent bg-surface-elevated ring-1 ring-accent/40'
                          : 'border-hairline bg-bg hover:border-accent'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 font-medium text-ink min-w-0 truncate">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: MUTAGEN_DOT[fm.mutagen] }}
                          aria-hidden="true"
                        />
                        <span className="truncate">
                          {fm.mutagen} · <span className="text-accent">{fm.starName}</span>
                        </span>
                      </span>
                      <span className="text-muted text-[11px] shrink-0 whitespace-nowrap">
                        {fm.isSelfMutagen
                          ? lang === 'vi'
                            ? 'Tự Hóa'
                            : 'Self'
                          : `→ ${fm.targetPalaceName}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-hairline">
              <h4 className="text-xs font-semibold text-ink">
                {lang === 'vi' ? '3 Tầng Tứ Hóa đang hiển thị' : 'Active 3-Layer Si Hua'}
              </h4>
              <div className="space-y-2 text-[11px]">
                <div className="p-2 rounded bg-bg border border-hairline">
                  <p className="font-semibold text-ink mb-1">
                    {lang === 'vi' ? '1. Năm Sinh (Bản Mệnh)' : '1. Birth Year (Natal)'}
                  </p>
                  <p className="text-muted leading-relaxed">
                    {chart.birthYearMutagens.map((m) => `${m.mutagen.replace('Hóa ', '')}: ${m.starName} (${m.palaceNameVi})`).join(' · ')}
                  </p>
                </div>
                <div className="p-2 rounded bg-bg border border-hairline">
                  <p className="font-semibold text-[#8C581E] dark:text-amber-300 mb-1">
                    {lang === 'vi' ? '2. Đại Hạn hiện chọn' : '2. Active Major Limit'}
                  </p>
                  <p className="text-muted leading-relaxed">
                    {chart.majorLimitMutagens.map((m) => `${m.mutagen.replace('Hóa ', '')}: ${m.starName} (${m.palaceNameVi})`).join(' · ')}
                  </p>
                </div>
                <div className="p-2 rounded bg-bg border border-hairline">
                  <p className="font-semibold text-[#2E5D8A] dark:text-sky-300 mb-1">
                    {lang === 'vi' ? `3. Lưu Niên ${chart.activeAnnualYear}` : `3. Annual ${chart.activeAnnualYear}`}
                  </p>
                  <p className="text-muted leading-relaxed">
                    {chart.annualMutagens.map((m) => `${m.mutagen.replace('Hóa ', '')}: ${m.starName} (${m.palaceNameVi})`).join(' · ')}
                  </p>
                </div>
              </div>
            </div>
          </>
        )}

        {tab === 'patterns' && (
          <div className="space-y-3">
            {chart.patterns.length === 0 ? (
              <p className="text-xs text-muted leading-relaxed">
                {lang === 'vi'
                  ? 'Lá số phân bố sao cân bằng không rơi vào các cực cách đặc biệt — nên đọc tổng hòa Tam Phương Tứ Chính và Tứ Hóa theo từng đại vận.'
                  : 'This chart distributes stars evenly without extreme classical formations—focus on the Life triad and decadal Si Hua shifts.'}
              </p>
            ) : (
              chart.patterns.map((pt) => (
                <div
                  key={pt.id}
                  onClick={() => {
                    if (pt.involvedBranches[0] !== undefined) {
                      onSelectBranch(pt.involvedBranches[0]);
                    }
                  }}
                  className="p-3 rounded-md border border-hairline bg-bg hover:border-accent transition-colors cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-heading text-sm font-semibold text-ink">
                      {lang === 'vi' ? pt.nameVi : pt.nameEn}
                    </h4>
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                        pt.category === 'auspicious'
                          ? 'bg-emerald-700/15 text-emerald-800 dark:text-emerald-300'
                          : pt.category === 'transformative'
                            ? 'bg-amber-700/15 text-amber-800 dark:text-amber-300'
                            : 'bg-rose-700/15 text-rose-800 dark:text-rose-300'
                      }`}
                    >
                      {lang === 'vi' ? pt.badgeVi : pt.badgeEn}
                    </span>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">
                    {lang === 'vi' ? pt.summaryVi : pt.summaryEn}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="p-3 border-t border-hairline bg-bg/50">
        <button
          type="button"
          onClick={() =>
            askAssistant(
              lang === 'vi'
                ? `Phân tích cung ${selectedPalace.palaceNameVi} (${selectedPalace.stemName} ${selectedPalace.branchName}) và Phi Hóa Tứ Hóa của cung này.`
                : `Analyze the ${selectedPalace.palaceNameEn} Palace (${selectedPalace.stemName} ${selectedPalace.branchName}) and its Flying Four Mutagens.`,
              'tu_vi',
            )
          }
          className="w-full py-2 px-3 rounded-md bg-accent text-accent-ink hover:opacity-90 font-medium text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-opacity"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {lang === 'vi' ? 'Hỏi Trợ lý về cung này' : 'Ask Assistant about this palace'}
          </span>
        </button>
      </div>
    </aside>
  );
}
