import { getZodiacGlyphKey, renderGlyphSvgString } from './astro-glyphs.ts';
import { resolveAngularCollisions, ZODIAC_SIGNS } from '../engines/western.ts';
import type { Language, WesternChart } from '../engines/types.ts';

export type KerykeionTheme = 'classic' | 'dark' | 'bw';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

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

export function buildKerykeionSheetSvg(options: {
  chart: WesternChart;
  lang: Language;
  theme: KerykeionTheme;
  anonymized: boolean;
}): { svg: string; width: number; height: number; bgColor: string } {
  const { chart, lang, theme, anonymized } = options;
  const width = 1560;
  const height = 940;

  const palettes: Record<
    KerykeionTheme,
    {
      bg: string;
      panel: string;
      ink: string;
      muted: string;
      border: string;
      accent: string;
      wheelBg: string;
      fire: string;
      earth: string;
      air: string;
      water: string;
      fireText: string;
      earthText: string;
      airText: string;
      waterText: string;
      harmonious: string;
      challenging: string;
      neutral: string;
    }
  > = {
    classic: {
      bg: '#FAF7F0',
      panel: '#FFFFFF',
      ink: '#1E2433',
      muted: '#5D667B',
      border: '#D8D2C5',
      accent: '#8B3A2B',
      wheelBg: '#FFFDF9',
      fire: '#FDE8E2',
      earth: '#E9F3E6',
      air: '#E7F0FA',
      water: '#ECE8FA',
      fireText: '#B83B28',
      earthText: '#2F6F42',
      airText: '#2B5F9E',
      waterText: '#5A4396',
      harmonious: '#2A7B50',
      challenging: '#BE3831',
      neutral: '#9A6E24',
    },
    dark: {
      bg: '#0C1222',
      panel: '#131C31',
      ink: '#F2F0E6',
      muted: '#99A5BE',
      border: '#2A3654',
      accent: '#E2B45C',
      wheelBg: '#0E152B',
      fire: '#3A1E24',
      earth: '#1B3028',
      air: '#1B2A42',
      water: '#272044',
      fireText: '#F07D67',
      earthText: '#6DC88D',
      airText: '#7BB6F4',
      waterText: '#B29BF2',
      harmonious: '#4DC484',
      challenging: '#EC6A63',
      neutral: '#E4B75F',
    },
    bw: {
      bg: '#FFFFFF',
      panel: '#FAFAFA',
      ink: '#111111',
      muted: '#555555',
      border: '#CCCCCC',
      accent: '#111111',
      wheelBg: '#FFFFFF',
      fire: '#F4F4F4',
      earth: '#EAEAEA',
      air: '#F8F8F8',
      water: '#EEEEEE',
      fireText: '#111111',
      earthText: '#111111',
      airText: '#111111',
      waterText: '#111111',
      harmonious: '#333333',
      challenging: '#111111',
      neutral: '#666666',
    },
  };

  const p = palettes[theme];
  const elemFill: Record<string, string> = {
    Fire: p.fire,
    Earth: p.earth,
    Air: p.air,
    Water: p.water,
  };
  const elemText: Record<string, string> = {
    Fire: p.fireText,
    Earth: p.earthText,
    Air: p.airText,
    Water: p.waterText,
  };

  const cx = 780;
  const cy = 486;
  const rOuter = 310;
  const rZodiacInner = 258;
  const rHouseInner = 160;
  const rAspect = 148;
  const rPlanet = 216;
  const rDegree = 182;

  const ascOffset = chart.ascendant ?? 0;
  const toWheelAngle = (eclLon: number) => (((ascOffset - eclLon) % 360) + 360) % 360;

  // Zodiac sectors + vector glyphs + 1°/5° ticks
  const zodiacSectors = ZODIAC_SIGNS.map((sign) => {
    const startLon = sign.index * 30;
    const endLon = startLon + 30;
    const a1 = toWheelAngle(startLon);
    const a2 = toWheelAngle(endLon);
    const midA = toWheelAngle(startLon + 15);
    const glyphPt = polar(cx, cy, (rOuter + rZodiacInner) / 2, midA);

    return `
      <path d="${describeSectorPath(cx, cy, rOuter, rZodiacInner, a1, a2)}" fill="${elemFill[sign.element]}" stroke="${p.border}" stroke-width="1" />
      ${renderGlyphSvgString(getZodiacGlyphKey(sign.index), glyphPt.x, glyphPt.y, 20, elemText[sign.element], 2)}
    `;
  }).join('');

  const ticks = Array.from({ length: 360 }, (_, deg) => {
    const a = toWheelAngle(deg);
    const isMajor = deg % 30 === 0;
    const isMid = deg % 5 === 0;
    const len = isMajor ? 10 : isMid ? 7 : 3.5;
    const outerPt = polar(cx, cy, rZodiacInner, a);
    const innerPt = polar(cx, cy, rZodiacInner - len, a);
    return `<line x1="${outerPt.x.toFixed(1)}" y1="${outerPt.y.toFixed(1)}" x2="${innerPt.x.toFixed(1)}" y2="${innerPt.y.toFixed(1)}" stroke="${p.muted}" stroke-width="${isMajor ? 1.2 : isMid ? 0.8 : 0.45}" opacity="${isMid ? 0.7 : 0.4}" />`;
  }).join('');

  // House spokes + numbers
  const houseSpokes = chart.houseCuspsDetailed
    .map((cusp, idx) => {
      const a = toWheelAngle(cusp.longitude);
      const isAngle = idx === 0 || idx === 3 || idx === 6 || idx === 9;
      const pOut = polar(cx, cy, rZodiacInner, a);
      const pIn = polar(cx, cy, rHouseInner, a);

      const nextLon = chart.houseCuspsDetailed[(idx + 1) % 12]?.longitude ?? (cusp.longitude + 30) % 360;
      const span = ((nextLon - cusp.longitude + 360) % 360) || 30;
      const midAngle = toWheelAngle(cusp.longitude + span / 2);
      const numPt = polar(cx, cy, rHouseInner + 14, midAngle);

      let angleLabel = '';
      if (idx === 0) angleLabel = 'ASC';
      if (idx === 3) angleLabel = 'IC';
      if (idx === 6) angleLabel = 'DSC';
      if (idx === 9) angleLabel = 'MC';
      const labelPt = angleLabel ? polar(cx, cy, rOuter + 18, a) : null;

      return `
        <line x1="${pOut.x.toFixed(1)}" y1="${pOut.y.toFixed(1)}" x2="${pIn.x.toFixed(1)}" y2="${pIn.y.toFixed(1)}" stroke="${isAngle ? p.accent : p.border}" stroke-width="${isAngle ? 2.2 : 1}" />
        <text x="${numPt.x.toFixed(1)}" y="${(numPt.y + 4).toFixed(1)}" text-anchor="middle" font-family="monospace" font-size="10" fill="${p.muted}">${cusp.house}</text>
        ${labelPt ? `<text x="${labelPt.x.toFixed(1)}" y="${(labelPt.y + 4).toFixed(1)}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="${p.accent}">${angleLabel}</text>` : ''}
      `;
    })
    .join('');

  // Aspects inside inner wheel
  const planetByName = new Map(chart.planets.map((pl) => [pl.nameEn, pl]));
  const majorAspectTypes = new Set(['conjunction', 'opposition', 'trine', 'square', 'sextile']);
  const aspectChords = chart.aspects
    .filter((a) => majorAspectTypes.has(a.type))
    .slice(0, 28)
    .map((asp) => {
      const pa = planetByName.get(asp.planetA);
      const pb = planetByName.get(asp.planetB);
      if (!pa || !pb) return '';
      const ptA = polar(cx, cy, rAspect, toWheelAngle(pa.longitude));
      const ptB = polar(cx, cy, rAspect, toWheelAngle(pb.longitude));
      const stroke =
        asp.nature === 'harmonious'
          ? p.harmonious
          : asp.nature === 'challenging'
            ? p.challenging
            : p.neutral;
      const dash = asp.type === 'sextile' ? '4 3' : asp.type === 'square' ? '7 3' : '';
      return `<line x1="${ptA.x.toFixed(1)}" y1="${ptA.y.toFixed(1)}" x2="${ptB.x.toFixed(1)}" y2="${ptB.y.toFixed(1)}" stroke="${stroke}" stroke-width="1.25" opacity="0.72" ${dash ? `stroke-dasharray="${dash}"` : ''} />`;
    })
    .join('');

  // Collision-resolved planets
  const rawAngles = chart.planets.map((pl) => ({ id: pl.id, angle: toWheelAngle(pl.longitude) }));
  const resolvedAngles = resolveAngularCollisions(rawAngles, 13.5);

  const planetMarks = chart.planets
    .map((pl) => {
      const trueAngle = toWheelAngle(pl.longitude);
      const dispAngle = resolvedAngles[pl.id] ?? trueAngle;
      const tickStart = polar(cx, cy, rZodiacInner - 1, trueAngle);
      const tickEnd = polar(cx, cy, rPlanet + 14, dispAngle);
      const badgePt = polar(cx, cy, rPlanet, dispAngle);
      const degPt = polar(cx, cy, rDegree, dispAngle);
      const color = elemText[pl.element];

      return `
        <line x1="${tickStart.x.toFixed(1)}" y1="${tickStart.y.toFixed(1)}" x2="${tickEnd.x.toFixed(1)}" y2="${tickEnd.y.toFixed(1)}" stroke="${color}" stroke-width="0.9" opacity="0.65" />
        <circle cx="${badgePt.x.toFixed(1)}" cy="${badgePt.y.toFixed(1)}" r="12" fill="${p.wheelBg}" stroke="${color}" stroke-width="1.3" />
        ${renderGlyphSvgString(pl.id, badgePt.x, badgePt.y, 15, color, 1.9)}
        <text x="${degPt.x.toFixed(1)}" y="${(degPt.y + 3).toFixed(1)}" text-anchor="middle" font-family="monospace" font-size="8.5" font-weight="600" fill="${p.ink}" stroke="${p.wheelBg}" stroke-width="2.6" paint-order="stroke">${Math.floor(pl.degreeInSign)}°${pl.retrograde ? 'R' : ''}</text>
      `;
    })
    .join('');

  // Left Column: Native Info + Elements + Qualities + Lunar Phase + House Cusps
  const displayName = anonymized
    ? lang === 'vi'
      ? 'Bản mệnh Ẩn danh'
      : 'Anonymized Native'
    : chart.input.name;
  const birthLine = anonymized
    ? lang === 'vi'
      ? 'Đã ẩn ngày/giờ/nơi sinh'
      : 'Birth metadata hidden'
    : `${chart.input.birthDate} · ${chart.input.birthTimeKnown && chart.input.birthTime ? chart.input.birthTime : '12:00*'} · ${chart.input.birthPlace}`;

  const elementsRows = chart.elementsDistribution
    .map((el, idx) => {
      const y = 216 + idx * 34;
      const barW = Math.round((el.percentage / 100) * 190);
      return `
        <text x="48" y="${y}" font-family="system-ui, sans-serif" font-size="12" fill="${p.ink}">${esc(lang === 'vi' ? el.labelVi : el.labelEn)}</text>
        <text x="366" y="${y}" text-anchor="end" font-family="monospace" font-size="12" font-weight="700" fill="${elemText[el.key] ?? p.ink}">${el.percentage}%</text>
        <rect x="48" y="${y + 6}" width="318" height="7" rx="3.5" fill="${p.border}" opacity="0.45" />
        <rect x="48" y="${y + 6}" width="${Math.max(4, barW)}" height="7" rx="3.5" fill="${elemText[el.key] ?? p.accent}" />
      `;
    })
    .join('');

  const qualitiesRows = chart.qualitiesDistribution
    .map((q, idx) => {
      const y = 396 + idx * 32;
      const barW = Math.round((q.percentage / 100) * 190);
      return `
        <text x="48" y="${y}" font-family="system-ui, sans-serif" font-size="12" fill="${p.ink}">${esc(lang === 'vi' ? q.labelVi : q.labelEn)}</text>
        <text x="366" y="${y}" text-anchor="end" font-family="monospace" font-size="12" font-weight="700" fill="${p.accent}">${q.percentage}%</text>
        <rect x="48" y="${y + 6}" width="318" height="6" rx="3" fill="${p.border}" opacity="0.45" />
        <rect x="48" y="${y + 6}" width="${Math.max(4, barW)}" height="6" rx="3" fill="${p.accent}" />
      `;
    })
    .join('');

  const houseRows = chart.houseCuspsDetailed
    .map((c, idx) => {
      const col = idx < 6 ? 0 : 1;
      const row = idx % 6;
      const x = 48 + col * 168;
      const y = 620 + row * 40;
      return `
        <text x="${x}" y="${y}" font-family="monospace" font-size="11.5" font-weight="700" fill="${p.muted}">H${c.house}</text>
        ${renderGlyphSvgString(getZodiacGlyphKey(c.signIndex), x + 38, y - 4, 15, p.ink, 1.8)}
        <text x="${x + 54}" y="${y}" font-family="monospace" font-size="11.5" fill="${p.ink}">${esc(c.formattedDegree)} ${esc(c.signCode)}</text>
      `;
    })
    .join('');

  // Right Column: Planets Table + Major Aspects
  const planetTableRows = chart.planets
    .slice(0, 13)
    .map((pl, idx) => {
      const y = 132 + idx * 34;
      const house =
        chart.effectiveHouseSystem === 'placidus' ? pl.housePlacidus : pl.houseWholeSign;
      return `
        ${renderGlyphSvgString(pl.id, 1188, y - 4, 15, elemText[pl.element], 1.9)}
        <text x="1206" y="${y}" font-family="system-ui, sans-serif" font-size="12" font-weight="600" fill="${p.ink}">${esc(lang === 'vi' ? pl.nameVi : pl.nameEn)}</text>
        ${renderGlyphSvgString(getZodiacGlyphKey(pl.signIndex), 1356, y - 4, 15, elemText[pl.element], 1.8)}
        <text x="1374" y="${y}" font-family="monospace" font-size="11.5" fill="${p.ink}">${esc(pl.formattedDegree)} ${esc(pl.signSymbol)}</text>
        <text x="1510" y="${y}" text-anchor="end" font-family="monospace" font-size="11.5" fill="${p.muted}">${house ? `H${house}` : '—'}${pl.retrograde ? ' Rx' : ''}</text>
      `;
    })
    .join('');

  const topAspectsRows = chart.aspects
    .filter((a) => majorAspectTypes.has(a.type))
    .slice(0, 10)
    .map((asp, idx) => {
      const y = 626 + idx * 27;
      const color =
        asp.nature === 'harmonious'
          ? p.harmonious
          : asp.nature === 'challenging'
            ? p.challenging
            : p.neutral;
      return `
        ${renderGlyphSvgString(asp.type, 1188, y - 4, 14, color, 2)}
        <text x="1204" y="${y}" font-family="system-ui, sans-serif" font-size="11.5" fill="${p.ink}">${esc(lang === 'vi' ? asp.planetAVi : asp.planetA)} – ${esc(lang === 'vi' ? asp.planetBVi : asp.planetB)}</text>
        <text x="1510" y="${y}" text-anchor="end" font-family="monospace" font-size="11" fill="${color}">${asp.orb.toFixed(1)}°</text>
      `;
    })
    .join('');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="${p.bg}" />

  <!-- Header -->
  <text x="48" y="44" font-family="Georgia, serif" font-size="13" letter-spacing="2.8" fill="${p.accent}">MINH KÍNH · WESTERN NATAL ASTROLOGY</text>
  <text x="1512" y="44" text-anchor="end" font-family="monospace" font-size="12" fill="${p.muted}">${chart.effectiveHouseSystem === 'placidus' ? 'PLACIDUS' : 'WHOLE SIGN'} · TROPICAL</text>
  <line x1="36" y1="60" x2="${width - 36}" y2="60" stroke="${p.border}" stroke-width="1" />

  <!-- Left Column Card -->
  <rect x="32" y="76" width="356" height="828" rx="10" fill="${p.panel}" stroke="${p.border}" stroke-width="1" />
  <text x="48" y="112" font-family="Georgia, serif" font-size="22" font-weight="700" fill="${p.ink}">${esc(displayName)}</text>
  <text x="48" y="136" font-family="system-ui, sans-serif" font-size="12" fill="${p.muted}">${esc(birthLine)}</text>
  <line x1="48" y1="154" x2="370" y2="154" stroke="${p.border}" stroke-width="1" />

  <text x="48" y="184" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" letter-spacing="1.2" fill="${p.accent}">${lang === 'vi' ? 'PHÂN BỔ 4 NGUYÊN TỐ' : 'ELEMENTS BALANCE'}</text>
  ${elementsRows}

  <text x="48" y="366" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" letter-spacing="1.2" fill="${p.accent}">${lang === 'vi' ? 'PHÂN BỔ 3 PHẨM CHẤT' : 'MODALITIES BALANCE'}</text>
  ${qualitiesRows}

  <rect x="48" y="498" width="322" height="58" rx="8" fill="${p.bg}" stroke="${p.border}" />
  <text x="64" y="522" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="${p.accent}">${lang === 'vi' ? 'PHA MẶT TRĂNG LÚC SINH' : 'NATAL LUNAR PHASE'}</text>
  <text x="64" y="544" font-family="system-ui, sans-serif" font-size="12.5" font-weight="600" fill="${p.ink}">${esc(lang === 'vi' ? chart.lunarPhase.nameVi : chart.lunarPhase.nameEn)} (${chart.lunarPhase.illuminationPct}%)</text>

  <text x="48" y="590" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" letter-spacing="1.2" fill="${p.accent}">${lang === 'vi' ? 'ĐỈNH 12 NHÀ (CUSPS)' : '12 HOUSE CUSPS'}</text>
  ${houseRows || `<text x="48" y="622" font-family="system-ui, sans-serif" font-size="12" fill="${p.muted}">${lang === 'vi' ? 'Chưa rõ giờ sinh — ẩn 12 Nhà.' : 'Birth time unknown — houses hidden.'}</text>`}

  <!-- Center Natal Wheel -->
  <circle cx="${cx}" cy="${cy}" r="${rOuter + 4}" fill="${p.wheelBg}" stroke="${p.border}" stroke-width="1.5" />
  ${zodiacSectors}
  ${ticks}
  <circle cx="${cx}" cy="${cy}" r="${rZodiacInner}" fill="none" stroke="${p.border}" stroke-width="1.4" />
  <circle cx="${cx}" cy="${cy}" r="${rHouseInner}" fill="${p.wheelBg}" stroke="${p.border}" stroke-width="1.2" />
  <circle cx="${cx}" cy="${cy}" r="${rAspect}" fill="none" stroke="${p.border}" stroke-width="0.8" stroke-dasharray="3 3" />
  ${houseSpokes}
  ${aspectChords}
  ${planetMarks}

  <!-- Right Column Card -->
  <rect x="1164" y="76" width="364" height="828" rx="10" fill="${p.panel}" stroke="${p.border}" stroke-width="1" />
  <text x="1182" y="102" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" letter-spacing="1.2" fill="${p.accent}">${lang === 'vi' ? 'TỌA ĐỘ HÀNH TINH &amp; ĐIỂM NHẠY' : 'PLANETARY POSITIONS'}</text>
  ${planetTableRows}

  <line x1="1182" y1="572" x2="1510" y2="572" stroke="${p.border}" stroke-width="1" />
  <text x="1182" y="598" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" letter-spacing="1.2" fill="${p.accent}">${lang === 'vi' ? 'GÓC CHIẾU CHÍNH (ASPECTS)' : 'MAJOR ASPECTS'}</text>
  ${topAspectsRows}

  <text x="780" y="924" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="11.5" fill="${p.muted}">Minh Kính · Pure Vector Kerykeion Sheet · ${lang === 'vi' ? 'Tài liệu chiêm nghiệm tham khảo' : 'Contemplative reference sheet'}</text>
</svg>`;

  return { svg, width, height, bgColor: p.bg };
}
