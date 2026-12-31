'use client';

import React from 'react';
import type { BaZiChart, FiveElement } from '../../engines/types.ts';

interface FiveElementsCycleSvgProps {
  elementsBreakdown: BaZiChart['elementsBreakdown'];
  dayMasterElement: FiveElement;
  dungThan: FiveElement[];
  hyThan: FiveElement[];
  kyThan: FiveElement[];
  lang: 'vi' | 'en';
}

const ELEMENT_ORDER: FiveElement[] = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'];

const ELEMENT_META: Record<
  FiveElement,
  { color: string; en: string; shortVi: string; shortEn: string }
> = {
  Mộc: { color: '#2F7D4E', en: 'Wood', shortVi: 'Mộc', shortEn: 'Wood' },
  Hỏa: { color: '#C8443C', en: 'Fire', shortVi: 'Hỏa', shortEn: 'Fire' },
  Thổ: { color: '#B8832E', en: 'Earth', shortVi: 'Thổ', shortEn: 'Earth' },
  Kim: { color: '#748091', en: 'Metal', shortVi: 'Kim', shortEn: 'Metal' },
  Thủy: { color: '#2F689C', en: 'Water', shortVi: 'Thủy', shortEn: 'Water' },
};

const CX = 160;
const CY = 152;
const RING_R = 96;

function polar(idx: number, radius = RING_R) {
  const angleDeg = -90 + idx * 72;
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CX + Math.cos(rad) * radius,
    y: CY + Math.sin(rad) * radius,
  };
}

export function FiveElementsCycleSvg({
  elementsBreakdown,
  dayMasterElement,
  dungThan,
  hyThan,
  kyThan,
  lang,
}: FiveElementsCycleSvgProps) {
  const pctMap = new Map<FiveElement, number>();
  for (const item of elementsBreakdown) {
    pctMap.set(item.element, item.percentage);
  }

  const nodes = ELEMENT_ORDER.map((el, idx) => {
    const pct = pctMap.get(el) ?? 0;
    const pos = polar(idx, RING_R);
    const radius = Math.max(20, Math.min(31, 18 + pct * 0.34));
    const roleTag = dungThan.includes(el)
      ? lang === 'vi'
        ? 'Dụng'
        : 'Useful'
      : hyThan.includes(el)
        ? lang === 'vi'
          ? 'Hỷ'
          : 'Fav'
        : kyThan.includes(el)
          ? lang === 'vi'
            ? 'Kỵ'
            : 'Avoid'
          : null;

    return {
      el,
      idx,
      pct,
      x: pos.x,
      y: pos.y,
      radius,
      isDayMaster: el === dayMasterElement,
      roleTag,
      meta: ELEMENT_META[el],
    };
  });

  // Outer Sheng (Generating) curved clockwise edges: i -> (i+1)%5
  const shengEdges = nodes.map((from, i) => {
    const to = nodes[(i + 1) % 5];
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;

    const startX = from.x + ux * (from.radius + 5);
    const startY = from.y + uy * (from.radius + 5);
    const endX = to.x - ux * (to.radius + 8);
    const endY = to.y - uy * (to.radius + 8);

    // Push midpoint outward from center for gentle arc
    const midX = (startX + endX) / 2;
    const midY = (startY + endY) / 2;
    const outDx = midX - CX;
    const outDy = midY - CY;
    const outDist = Math.hypot(outDx, outDy) || 1;
    const ctrlX = midX + (outDx / outDist) * 20;
    const ctrlY = midY + (outDy / outDist) * 20;

    return {
      key: `sheng-${from.el}-${to.el}`,
      d: `M ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`,
    };
  });

  // Inner Ke (Controlling) pentagram chords: i -> (i+2)%5
  const keEdges = nodes.map((from, i) => {
    const to = nodes[(i + 2) % 5];
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;

    const x1 = from.x + ux * (from.radius + 4);
    const y1 = from.y + uy * (from.radius + 4);
    const x2 = to.x - ux * (to.radius + 7);
    const y2 = to.y - uy * (to.radius + 7);

    return {
      key: `ke-${from.el}-${to.el}`,
      x1,
      y1,
      x2,
      y2,
    };
  });

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 320 300"
        className="w-full max-w-[290px] h-auto select-none"
        role="img"
        aria-label={
          lang === 'vi'
            ? 'Sơ đồ Ngũ Hành Tương Sinh – Tương Khắc'
            : 'Five Elements Generating and Controlling Cycle'
        }
      >
        <defs>
          <marker
            id="mk-sheng-arrow"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 8 5 L 0 9 z" fill="#2F7D4E" />
          </marker>
          <marker
            id="mk-ke-arrow"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 7.5 5 L 0 8.5 z" fill="#B84B3E" fillOpacity="0.65" />
          </marker>
        </defs>

        {/* Subtle reference ring */}
        <circle
          cx={CX}
          cy={CY}
          r={RING_R}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.09"
          strokeWidth="1"
        />

        {/* Inner Ke (Controlling) pentagram dashed chords */}
        {keEdges.map((edge) => (
          <line
            key={edge.key}
            x1={edge.x1}
            y1={edge.y1}
            x2={edge.x2}
            y2={edge.y2}
            stroke="#B84B3E"
            strokeOpacity="0.42"
            strokeWidth="1.25"
            strokeDasharray="4 3"
            markerEnd="url(#mk-ke-arrow)"
          />
        ))}

        {/* Outer Sheng (Generating) curved solid arcs */}
        {shengEdges.map((edge) => (
          <path
            key={edge.key}
            d={edge.d}
            fill="none"
            stroke="#2F7D4E"
            strokeOpacity="0.72"
            strokeWidth="1.7"
            markerEnd="url(#mk-sheng-arrow)"
          />
        ))}

        {/* Center label */}
        <text
          x={CX}
          y={CY - 3}
          textAnchor="middle"
          className="fill-muted text-[9px] font-medium uppercase tracking-[0.12em]"
        >
          {lang === 'vi' ? 'Sinh · Khắc' : 'Sheng · Ke'}
        </text>
        <text
          x={CX}
          y={CY + 11}
          textAnchor="middle"
          className="fill-ink text-[10px] font-semibold"
        >
          {lang === 'vi' ? `Nhật Chủ: ${dayMasterElement}` : `DM: ${ELEMENT_META[dayMasterElement].en}`}
        </text>

        {/* Five Element Nodes */}
        {nodes.map((node) => {
          const badgePos = polar(node.idx, RING_R + node.radius + 13);
          return (
            <g key={node.el}>
              {node.isDayMaster && (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.radius + 4.5}
                  fill="none"
                  stroke={node.meta.color}
                  strokeWidth="1.8"
                  strokeDasharray="3 2"
                />
              )}
              <circle
                cx={node.x}
                cy={node.y}
                r={node.radius}
                fill={node.meta.color}
                fillOpacity="0.16"
                stroke={node.meta.color}
                strokeWidth={node.isDayMaster ? '2.2' : '1.5'}
              />
              <text
                x={node.x}
                y={node.y - 2}
                textAnchor="middle"
                fill={node.meta.color}
                fontSize="11.5"
                fontWeight="700"
              >
                {lang === 'vi' ? node.meta.shortVi : node.meta.shortEn}
              </text>
              <text
                x={node.x}
                y={node.y + 11}
                textAnchor="middle"
                className="fill-ink font-data text-[9.5px] font-semibold"
              >
                {Math.round(node.pct)}%
              </text>
              {node.roleTag && (
                <text
                  x={badgePos.x}
                  y={badgePos.y + 3}
                  textAnchor="middle"
                  fill={
                    dungThan.includes(node.el)
                      ? '#9E2A2B'
                      : hyThan.includes(node.el)
                        ? '#2F7D4E'
                        : '#748091'
                  }
                  fontSize="9"
                  fontWeight="700"
                >
                  {node.roleTag}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-muted mt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-[#2F7D4E] inline-block" />
          <span>{lang === 'vi' ? 'Tương Sinh (vòng ngoài)' : 'Generating (outer)'}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 border-t border-dashed border-[#B84B3E] inline-block" />
          <span>{lang === 'vi' ? 'Tương Khắc (ngôi sao)' : 'Controlling (inner)'}</span>
        </span>
      </div>
    </div>
  );
}
