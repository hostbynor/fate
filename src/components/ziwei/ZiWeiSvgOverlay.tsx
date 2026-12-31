'use client';

import React from 'react';
import type { ZiWeiMutagen, ZiWeiPalace } from '../../engines/types.ts';

interface ZiWeiSvgOverlayProps {
  palaces: ZiWeiPalace[];
  selectedBranch: number;
  showFlyingLines: boolean;
  activeTransform?: ZiWeiMutagen | null;
}

const MUTAGEN_STROKE: Record<string, string> = {
  'Hóa Lộc': '#2D6A56',
  'Hóa Quyền': '#9A6324',
  'Hóa Khoa': '#2E5D8A',
  'Hóa Kỵ': '#9A3A3A',
};

function anchorForPalace(p: ZiWeiPalace): { x: number; y: number } {
  // Normalized 1000 x 1000 coordinate system over the locked 4x4 grid.
  // Center 2x2 courtyard spans x: [250, 750], y: [250, 750].
  // Anchor strictly on the inner border edges of the 12 palaces so rays never stab into star labels.
  const x = p.gridCol === 0 ? 250 : p.gridCol === 3 ? 750 : (p.gridCol + 0.5) * 250;
  const y = p.gridRow === 0 ? 250 : p.gridRow === 3 ? 750 : (p.gridRow + 0.5) * 250;
  return { x, y };
}

export function ZiWeiSvgOverlay({
  palaces,
  selectedBranch,
  showFlyingLines,
  activeTransform = null,
}: ZiWeiSvgOverlayProps) {
  const origin = palaces.find((p) => p.branchIndex === selectedBranch);
  if (!origin) return null;

  const byBranch = new Map<number, ZiWeiPalace>();
  for (const p of palaces) byBranch.set(p.branchIndex, p);

  const p0 = anchorForPalace(origin);
  const opposite = byBranch.get(origin.sanFangSiZheng[1]);
  const trineA = byBranch.get(origin.sanFangSiZheng[2]);
  const trineB = byBranch.get(origin.sanFangSiZheng[3]);

  const oppPt = opposite ? anchorForPalace(opposite) : null;
  const triAPt = trineA ? anchorForPalace(trineA) : null;
  const triBPt = trineB ? anchorForPalace(trineB) : null;

  return (
    <svg
      viewBox="0 0 1000 1000"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-0"
    >
      <defs>
        {Object.entries(MUTAGEN_STROKE).map(([key, color]) => (
          <marker
            key={key}
            id={`ziwei-arrow-${key.replace(/\s+/g, '-')}`}
            markerWidth="7"
            markerHeight="7"
            refX="5.5"
            refY="3.5"
            orient="auto"
          >
            <polygon points="0 0, 6.5 3.5, 0 7" fill={color} />
          </marker>
        ))}
      </defs>

      {/* Tam Phương triangle — thin dashed, subtle */}
      {triAPt && triBPt && (
        <polygon
          points={`${p0.x},${p0.y} ${triAPt.x},${triAPt.y} ${triBPt.x},${triBPt.y}`}
          fill="var(--accent)"
          fillOpacity="0.025"
          stroke="var(--accent-secondary)"
          strokeWidth="1.4"
          strokeDasharray="6 5"
          opacity="0.32"
        />
      )}

      {/* Tứ Chính opposition line — thin dashed, subtle */}
      {oppPt && (
        <line
          x1={p0.x}
          y1={p0.y}
          x2={oppPt.x}
          y2={oppPt.y}
          stroke="var(--accent)"
          strokeWidth="1.4"
          strokeDasharray="6 5"
          opacity="0.32"
        />
      )}

      {/* Flying Star (Phi Hóa Tứ Hóa) curved Bézier rays */}
      {showFlyingLines &&
        origin.flyingMutagens.map((fm, idx) => {
          const target = byBranch.get(fm.targetBranchIndex);
          if (!target) return null;
          const color = MUTAGEN_STROKE[fm.mutagen] ?? '#B91C1C';
          const isHighlighted = activeTransform === fm.mutagen;
          const isDimmed = activeTransform !== null && !isHighlighted;
          const strokeOpacity = isHighlighted ? 1 : isDimmed ? 0.14 : 0.45;
          const strokeWidth = isHighlighted ? 2.2 : 1.3;

          if (fm.isSelfMutagen) {
            return (
              <circle
                key={`${fm.mutagen}-${idx}`}
                cx={p0.x}
                cy={p0.y}
                r={12 + idx * 4}
                fill="none"
                stroke={color}
                strokeWidth={strokeWidth}
                strokeDasharray="4 3"
                opacity={strokeOpacity}
                style={{
                  transition: 'opacity 180ms ease, stroke-width 180ms ease',
                  filter: isHighlighted ? `drop-shadow(0 0 4px ${color})` : undefined,
                }}
              />
            );
          }

          const pt = anchorForPalace(target);
          const midX = (p0.x + pt.x) / 2 + (idx - 1.5) * 24;
          const midY = (p0.y + pt.y) / 2 + (idx - 1.5) * 18;
          return (
            <path
              key={`${fm.mutagen}-${idx}`}
              d={`M ${p0.x} ${p0.y} Q ${midX} ${midY} ${pt.x} ${pt.y}`}
              fill="none"
              stroke={color}
              strokeWidth={strokeWidth}
              opacity={strokeOpacity}
              markerEnd={`url(#ziwei-arrow-${fm.mutagen.replace(/\s+/g, '-')})`}
              style={{
                transition: 'opacity 180ms ease, stroke-width 180ms ease',
                filter: isHighlighted ? `drop-shadow(0 0 4px ${color})` : undefined,
              }}
            />
          );
        })}

      <circle cx={p0.x} cy={p0.y} r="5.5" fill="var(--accent)" opacity="0.7" />
    </svg>
  );
}
