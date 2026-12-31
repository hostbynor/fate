'use client';

import React, { useMemo } from 'react';
import { AstroGlyph } from './AstroGlyph.tsx';
import { useAppContext } from '../AppContext.tsx';
import type { Language, WesternAspect, WesternPlanet } from '../../engines/types.ts';

export type WesternSelection =
  | { type: 'planet'; planetId: string }
  | { type: 'aspect'; p1: string; p2: string; aspectType: string }
  | null;

interface AspectMatrixGridProps {
  planets: WesternPlanet[];
  aspects: WesternAspect[];
  lang: Language;
  activeSelection: WesternSelection;
  onSelect: (selection: WesternSelection) => void;
  onHover: (selection: WesternSelection) => void;
  embedded?: boolean;
}

export function AspectMatrixGrid({
  planets,
  aspects,
  lang,
  activeSelection,
  onSelect,
  onHover,
  embedded = false,
}: AspectMatrixGridProps) {
  const { colorScheme } = useAppContext();
  const isLight = colorScheme === 'light';
  const bodies = useMemo(() => planets.slice(0, 10), [planets]);

  const planetIdByName = useMemo(
    () => new Map(planets.map((p) => [p.nameEn, p.id])),
    [planets],
  );

  const aspectLookup = useMemo(() => {
    const map = new Map<string, WesternAspect>();
    for (const asp of aspects) {
      map.set(`${asp.planetA}::${asp.planetB}`, asp);
      map.set(`${asp.planetB}::${asp.planetA}`, asp);
    }
    return map;
  }, [aspects]);

  const natureColor = (nature: WesternAspect['nature']) => {
    if (nature === 'harmonious') return isLight ? 'text-[#2D6A56]' : 'text-emerald-400';
    if (nature === 'challenging') return isLight ? 'text-[#9A4242]' : 'text-rose-400';
    return isLight ? 'text-[#9A6324]' : 'text-amber-300';
  };

  const isPlanetHighlighted = (planetId: string) => {
    if (!activeSelection) return false;
    if (activeSelection.type === 'planet') return activeSelection.planetId === planetId;
    return activeSelection.p1 === planetId || activeSelection.p2 === planetId;
  };

  const isAspectCellHighlighted = (rowId: string, colId: string, asp: WesternAspect | undefined) => {
    if (!activeSelection || !asp) return false;
    if (activeSelection.type === 'planet') {
      return activeSelection.planetId === rowId || activeSelection.planetId === colId;
    }
    return (
      (activeSelection.p1 === rowId && activeSelection.p2 === colId) ||
      (activeSelection.p1 === colId && activeSelection.p2 === rowId)
    );
  };

  const handleTogglePlanet = (planetId: string) => {
    if (activeSelection?.type === 'planet' && activeSelection.planetId === planetId) {
      onSelect(null);
    } else {
      onSelect({ type: 'planet', planetId });
    }
  };

  const handleToggleAspect = (asp: WesternAspect) => {
    const p1 = planetIdByName.get(asp.planetA) ?? asp.planetA;
    const p2 = planetIdByName.get(asp.planetB) ?? asp.planetB;
    if (
      activeSelection?.type === 'aspect' &&
      ((activeSelection.p1 === p1 && activeSelection.p2 === p2) ||
        (activeSelection.p1 === p2 && activeSelection.p2 === p1))
    ) {
      onSelect(null);
    } else {
      onSelect({ type: 'aspect', p1, p2, aspectType: asp.type });
    }
  };

  const content = (
    <div className="space-y-3">
      {!embedded && (
        <div>
          <h2 className="font-heading text-lg font-semibold text-ink">
            {lang === 'vi' ? 'Ma Trận Góc Chiếu' : 'Interactive Aspect Matrix'}
          </h2>
          <p className="text-xs text-muted">
            {lang === 'vi'
              ? 'Nhấp hoặc di chuột vào ô góc chiếu để xem độ lệch và tô sáng dây nối trên bản đồ sao.'
              : 'Click or hover any cell to inspect exact orb and highlight the chord on the natal wheel.'}
          </p>
        </div>
      )}

      <div className="overflow-x-auto pb-1">
        <table className="border-collapse text-xs mx-auto">
          <tbody>
            {bodies.map((rowBody, rIdx) => (
              <tr key={rowBody.id}>
                {bodies.map((colBody, cIdx) => {
                  if (cIdx > rIdx) {
                    return <td key={colBody.id} className="w-8 h-8 sm:w-9 sm:h-9" />;
                  }
                  if (cIdx === rIdx) {
                    const active = isPlanetHighlighted(rowBody.id);
                    return (
                      <td
                        key={colBody.id}
                        className={`w-8 h-8 sm:w-9 sm:h-9 border border-hairline text-center align-middle cursor-pointer transition-colors ${
                          active ? 'bg-accent/20 ring-1 ring-accent' : 'bg-bg/90 hover:bg-bg'
                        }`}
                        title={lang === 'vi' ? rowBody.nameVi : rowBody.nameEn}
                        onMouseEnter={() => onHover({ type: 'planet', planetId: rowBody.id })}
                        onMouseLeave={() => onHover(null)}
                        onClick={() => handleTogglePlanet(rowBody.id)}
                      >
                        <AstroGlyph glyphKey={rowBody.id} size={15} className="text-accent" />
                      </td>
                    );
                  }
                  const asp = aspectLookup.get(`${rowBody.nameEn}::${colBody.nameEn}`);
                  const highlighted = isAspectCellHighlighted(rowBody.id, colBody.id, asp);
                  const dimmed = Boolean(activeSelection && asp && !highlighted);
                  return (
                    <td
                      key={colBody.id}
                      className={`w-8 h-8 sm:w-9 sm:h-9 border border-hairline text-center align-middle transition-all ${
                        asp ? 'bg-surface hover:bg-bg cursor-pointer' : 'bg-bg/25'
                      } ${highlighted ? 'ring-1 ring-accent bg-accent/15' : ''} ${
                        dimmed ? 'opacity-35' : ''
                      }`}
                      onMouseEnter={() => {
                        if (asp) {
                          const p1 = planetIdByName.get(asp.planetA) ?? rowBody.id;
                          const p2 = planetIdByName.get(asp.planetB) ?? colBody.id;
                          onHover({ type: 'aspect', p1, p2, aspectType: asp.type });
                        }
                      }}
                      onMouseLeave={() => onHover(null)}
                      onClick={() => {
                        if (asp) handleToggleAspect(asp);
                      }}
                      title={
                        asp
                          ? `${lang === 'vi' ? asp.planetAVi : asp.planetA} ${lang === 'vi' ? asp.nameVi : asp.nameEn} ${lang === 'vi' ? asp.planetBVi : asp.planetB} (${asp.orb.toFixed(1)}°)`
                          : ''
                      }
                    >
                      {asp ? (
                        <div className="flex flex-col items-center justify-center leading-none">
                          <AstroGlyph
                            glyphKey={asp.type}
                            size={13}
                            className={natureColor(asp.nature)}
                          />
                          <span className="font-data text-[8px] text-muted mt-0.5">
                            {asp.orb.toFixed(0)}°
                          </span>
                        </div>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  if (embedded) return content;

  return (
    <section className="rounded-lg border border-hairline bg-surface p-4 sm:p-5">
      {content}
    </section>
  );
}
