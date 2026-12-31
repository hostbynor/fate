'use client';

import React from 'react';
import type { ZodiacCompatibilityResult } from '../../engines/zodiac.ts';

interface CompatibilityGaugeProps {
  result: ZodiacCompatibilityResult;
  lang: 'vi' | 'en';
}

export function CompatibilityGauge({ result, lang }: CompatibilityGaugeProps) {
  const score = Math.max(0, Math.min(100, Math.round(result.overallScore)));
  const r = 42;
  const circumference = 2 * Math.PI * r;
  const strokeDashoffset = circumference * (1 - score / 100);

  const toneColor =
    score >= 82 ? '#2F7D4E' : score >= 68 ? '#C28B37' : '#9E2A2B';

  const metrics = [
    {
      key: 'love',
      label: lang === 'vi' ? 'Tình cảm & Cộng hưởng' : 'Love & Resonance',
      value: result.subScores.love,
    },
    {
      key: 'communication',
      label: lang === 'vi' ? 'Giao tiếp & Đối thoại' : 'Communication',
      value: result.subScores.communication,
    },
    {
      key: 'values',
      label: lang === 'vi' ? 'Giá trị sống' : 'Shared Values',
      value: result.subScores.values,
    },
    {
      key: 'trust',
      label: lang === 'vi' ? 'Độ tin cậy bền vững' : 'Long-term Trust',
      value: result.subScores.trust,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[118px_minmax(0,1fr)] gap-4 items-center pt-1">
      <div className="flex flex-col items-center justify-center">
        <svg
          width="112"
          height="112"
          viewBox="0 0 112 112"
          role="img"
          aria-label={
            lang === 'vi'
              ? `Độ tương hợp tổng thể ${score}%`
              : `Overall compatibility score ${score}%`
          }
          className="select-none"
        >
          <circle
            cx="56"
            cy="56"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.12"
            strokeWidth="8"
          />
          <circle
            cx="56"
            cy="56"
            r={r}
            fill="none"
            stroke={toneColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 56 56)"
          />
          <text
            x="56"
            y="53"
            textAnchor="middle"
            className="fill-ink font-data text-[22px] font-bold"
          >
            {score}%
          </text>
          <text
            x="56"
            y="69"
            textAnchor="middle"
            className="fill-muted text-[9.5px] uppercase tracking-[0.08em]"
          >
            {lang === 'vi' ? 'Hòa hợp' : 'Synergy'}
          </text>
        </svg>
      </div>

      <div className="space-y-2.5">
        {metrics.map((m) => (
          <div key={m.key} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted">{m.label}</span>
              <span className="font-data tabular-nums font-semibold text-ink">
                {m.value}%
              </span>
            </div>
            <div className="h-2 w-full rounded-sm bg-surface overflow-hidden border border-hairline">
              <div
                className="h-full rounded-sm transition-all duration-300"
                style={{
                  width: `${Math.max(6, Math.min(100, m.value))}%`,
                  backgroundColor: toneColor,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
