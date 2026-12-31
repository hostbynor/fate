import type { Language, ZiWeiChart, ZiWeiPalace } from '../engines/types.ts';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const MUTAGEN_SHORT: Record<string, { label: string; color: string }> = {
  'Hóa Lộc': { label: 'Lộc', color: '#2F7D4E' },
  'Hóa Quyền': { label: 'Quyền', color: '#B84B2A' },
  'Hóa Khoa': { label: 'Khoa', color: '#2A6399' },
  'Hóa Kỵ': { label: 'Kỵ', color: '#9E1F2E' },
};

export function buildZiWeiSheetSvg(options: {
  chart: ZiWeiChart;
  lang: Language;
  dark: boolean;
  anonymized: boolean;
  selectedBranch: number;
  schoolLabel: string;
}): { svg: string; width: number; height: number; bgColor: string } {
  const { chart, lang, dark, anonymized, selectedBranch, schoolLabel } = options;
  const width = 1440;
  const height = 1040;

  const palette = dark
    ? {
        bg: '#14110F',
        surface: '#1D1916',
        centerBg: '#191512',
        ink: '#F4EDE1',
        muted: '#B5A692',
        accent: '#D97B4A',
        gold: '#C8A45D',
        border: '#3C322A',
        highlightBg: '#27201B',
        major: '#F3C88A',
        auspicious: '#69B58C',
        malefic: '#E06C62',
        aux: '#A99C8C',
      }
    : {
        bg: '#F8F2E6',
        surface: '#FFFBF2',
        centerBg: '#F4ECDC',
        ink: '#211A14',
        muted: '#6E5F50',
        accent: '#9E3422',
        gold: '#9B7634',
        border: '#D7C9B2',
        highlightBg: '#F5E7D2',
        major: '#8B2618',
        auspicious: '#1F6A4A',
        malefic: '#A33329',
        aux: '#6A5B4B',
      };

  const marginX = 48;
  const marginY = 48;
  const cellW = 336;
  const cellH = 236;

  const selectedPalace = chart.palaces.find((p) => p.branchIndex === selectedBranch);
  const sanFangSet = new Set(selectedPalace?.sanFangSiZheng ?? []);

  const cellCenter = (p: ZiWeiPalace) => ({
    x: marginX + p.gridCol * cellW + cellW / 2,
    y: marginY + p.gridRow * cellH + cellH / 2,
  });

  const palaceSvgChunks = chart.palaces
    .map((p) => {
      const x = marginX + p.gridCol * cellW;
      const y = marginY + p.gridRow * cellH;
      const isSelected = p.branchIndex === selectedBranch;
      const inSanFang = sanFangSet.has(p.branchIndex);
      const fill = isSelected || inSanFang ? palette.highlightBg : palette.surface;
      const stroke = isSelected ? palette.accent : inSanFang ? palette.gold : palette.border;
      const strokeW = isSelected ? 2.4 : inSanFang ? 1.5 : 1;

      const majors = p.stars.filter((s) => s.category === 'major');
      const auspicious = p.stars.filter((s) => s.category === 'auspicious');
      const malefics = p.stars.filter((s) => s.category === 'malefic');
      const aux = p.stars.filter((s) => s.category === 'auxiliary');

      const flags: string[] = [];
      if (p.isLifePalace) flags.push(lang === 'vi' ? 'MỆNH' : 'LIFE');
      if (p.isBodyPalace) flags.push(lang === 'vi' ? 'THÂN' : 'BODY');
      if (p.isLaiNhanPalace) flags.push(lang === 'vi' ? 'LAI NHÂN' : 'LAI NHAN');
      if (p.hasTuan) flags.push('TUẦN');
      if (p.hasTriet) flags.push('TRIỆT');

      const majorLines = majors
        .map((s, idx) => {
          const mut = s.mutagen ? MUTAGEN_SHORT[s.mutagen] : null;
          const label = `${s.nameVi}${s.brightness ? ` (${s.brightness[0]})` : ''}${mut ? ` [${mut.label}]` : ''}`;
          return `<text x="${x + 14}" y="${y + 56 + idx * 19}" font-family="Georgia, serif" font-size="14" font-weight="700" fill="${palette.major}">${esc(label)}</text>`;
        })
        .join('');

      const leftSub = [...auspicious, ...aux].slice(0, 6);
      const rightSub = malefics.slice(0, 6);

      const leftSubLines = leftSub
        .map((s, idx) => {
          const mut = s.mutagen ? ` [${MUTAGEN_SHORT[s.mutagen]?.label ?? ''}]` : '';
          return `<text x="${x + 14}" y="${y + 104 + idx * 16}" font-family="system-ui, sans-serif" font-size="11.5" fill="${s.category === 'auspicious' ? palette.auspicious : palette.aux}">${esc(s.nameVi + mut)}</text>`;
        })
        .join('');

      const rightSubLines = rightSub
        .map((s, idx) => {
          const mut = s.mutagen ? ` [${MUTAGEN_SHORT[s.mutagen]?.label ?? ''}]` : '';
          return `<text x="${x + cellW - 14}" y="${y + 104 + idx * 16}" text-anchor="end" font-family="system-ui, sans-serif" font-size="11.5" fill="${palette.malefic}">${esc(s.nameVi + mut)}</text>`;
        })
        .join('');

      const title = lang === 'vi' ? p.palaceNameVi.toUpperCase() : p.palaceNameEn.toUpperCase();
      const stemBranch = `${p.stemName} ${p.branchName}`;

      return `
        <g>
          <rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" />
          <line x1="${x}" y1="${y + 32}" x2="${x + cellW}" y2="${y + 32}" stroke="${palette.border}" stroke-width="0.8" />
          <text x="${x + 14}" y="${y + 21}" font-family="Georgia, serif" font-size="13.5" font-weight="700" fill="${palette.ink}">${esc(title)}</text>
          <text x="${x + cellW - 14}" y="${y + 21}" text-anchor="end" font-family="monospace" font-size="11.5" fill="${palette.muted}">${esc(stemBranch)}</text>
          ${majorLines}
          ${leftSubLines}
          ${rightSubLines}
          <line x1="${x}" y1="${y + cellH - 28}" x2="${x + cellW}" y2="${y + cellH - 28}" stroke="${palette.border}" stroke-width="0.7" />
          <text x="${x + 14}" y="${y + cellH - 10}" font-family="monospace" font-size="11" fill="${palette.muted}">${p.majorLimitStart}–${p.majorLimitEnd}</text>
          <text x="${x + cellW - 14}" y="${y + cellH - 10}" text-anchor="end" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="${palette.accent}">${esc(flags.join(' · '))}</text>
        </g>
      `;
    })
    .join('');

  // Overlay Tam Phương Tứ Chính lines inside center area
  let overlayLines = '';
  if (selectedPalace) {
    const origin = cellCenter(selectedPalace);
    const targets = selectedPalace.sanFangSiZheng
      .slice(1)
      .map((b) => chart.palaces.find((p) => p.branchIndex === b))
      .filter((p): p is ZiWeiPalace => Boolean(p));

    overlayLines = targets
      .map((t, i) => {
        const pt = cellCenter(t);
        return `<line x1="${origin.x}" y1="${origin.y}" x2="${pt.x}" y2="${pt.y}" stroke="${i === 0 ? palette.accent : palette.gold}" stroke-width="${i === 0 ? 1.8 : 1.3}" stroke-dasharray="${i === 0 ? '6 4' : '4 4'}" opacity="0.45" />`;
      })
      .join('');
  }

  const centerX = marginX + cellW;
  const centerY = marginY + cellH;
  const centerW = cellW * 2;
  const centerH = cellH * 2;

  const displayName = anonymized
    ? lang === 'vi'
      ? 'Bản mệnh Ẩn danh'
      : 'Anonymized Native'
    : chart.input.name;

  const birthLine = anonymized
    ? `${lang === 'vi' ? 'Âm lịch' : 'Lunar'}: ${chart.lunarDate.yearStem} ${chart.lunarDate.yearBranch} · ${chart.cucNameVi}`
    : `${chart.input.birthDate} · ${chart.input.birthTimeKnown && chart.input.birthTime ? chart.input.birthTime : '—'} · ${chart.input.birthPlace}`;

  const patternNames = chart.patterns
    .slice(0, 4)
    .map((pt) => (lang === 'vi' ? pt.nameVi : pt.nameEn))
    .join(' · ');

  const birthMutagenLine = chart.birthYearMutagens
    .map((m) => `${MUTAGEN_SHORT[m.mutagen]?.label ?? m.mutagen}: ${m.starName}`)
    .join('  |  ');

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="${palette.bg}" />
  <rect x="20" y="20" width="${width - 40}" height="${height - 40}" fill="none" stroke="${palette.gold}" stroke-width="1.5" opacity="0.6" />
  ${palaceSvgChunks}
  <g>
    <rect x="${centerX}" y="${centerY}" width="${centerW}" height="${centerH}" fill="${palette.centerBg}" stroke="${palette.gold}" stroke-width="1.6" />
    ${overlayLines}
    <text x="${centerX + centerW / 2}" y="${centerY + 56}" text-anchor="middle" font-family="Georgia, serif" font-size="13" letter-spacing="3" fill="${palette.accent}">MINH KÍNH · TỬ VI ĐẨU SỐ</text>
    <text x="${centerX + centerW / 2}" y="${centerY + 98}" text-anchor="middle" font-family="Georgia, serif" font-size="28" font-weight="700" fill="${palette.ink}">${esc(displayName)}</text>
    <text x="${centerX + centerW / 2}" y="${centerY + 128}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" fill="${palette.muted}">${esc(birthLine)}</text>
    <line x1="${centerX + 56}" y1="${centerY + 150}" x2="${centerX + centerW - 56}" y2="${centerY + 150}" stroke="${palette.border}" stroke-width="1" />

    <text x="${centerX + 56}" y="${centerY + 186}" font-family="system-ui, sans-serif" font-size="13" fill="${palette.muted}">${lang === 'vi' ? 'Trường phái:' : 'School:'} <tspan fill="${palette.ink}" font-weight="600">${esc(schoolLabel)}</tspan></text>
    <text x="${centerX + 56}" y="${centerY + 214}" font-family="system-ui, sans-serif" font-size="13" fill="${palette.muted}">${lang === 'vi' ? 'Âm lịch:' : 'Lunar:'} <tspan fill="${palette.ink}" font-weight="600">${chart.lunarDate.day}/${chart.lunarDate.month}/${chart.lunarDate.year} (${esc(chart.lunarDate.yearStem)} ${esc(chart.lunarDate.yearBranch)} · ${esc(chart.lunarDate.hourBranch)})</tspan></text>
    <text x="${centerX + 56}" y="${centerY + 242}" font-family="system-ui, sans-serif" font-size="13" fill="${palette.muted}">${lang === 'vi' ? 'Âm Dương &amp; Cục:' : 'Bureau:'} <tspan fill="${palette.ink}" font-weight="600">${esc(lang === 'vi' ? chart.yinYangDirectionVi : chart.yinYangDirectionEn)} · ${esc(lang === 'vi' ? chart.cucNameVi : chart.cucNameEn)}</tspan></text>
    <text x="${centerX + 56}" y="${centerY + 270}" font-family="system-ui, sans-serif" font-size="13" fill="${palette.muted}">${lang === 'vi' ? 'Nạp Âm · Chủ:' : 'Na Yin &amp; Lords:'} <tspan fill="${palette.ink}" font-weight="600">${esc(lang === 'vi' ? chart.napAmVi : chart.napAmEn)} · ${esc(chart.menhChu)} / ${esc(chart.thanChu)}</tspan></text>

    <rect x="${centerX + 44}" y="${centerY + 296}" width="${centerW - 88}" height="52" rx="6" fill="${palette.surface}" stroke="${palette.border}" />
    <text x="${centerX + centerW / 2}" y="${centerY + 316}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="${palette.accent}">${lang === 'vi' ? 'TỨ HÓA NĂM SINH' : 'NATAL FOUR MUTAGENS'}</text>
    <text x="${centerX + centerW / 2}" y="${centerY + 336}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="${palette.ink}">${esc(birthMutagenLine)}</text>

    <text x="${centerX + centerW / 2}" y="${centerY + 382}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="${palette.gold}">${lang === 'vi' ? 'CÁCH CỤC NỔI BẬT' : 'KEY CLASSICAL PATTERNS'}</text>
    <text x="${centerX + centerW / 2}" y="${centerY + 404}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12.5" fill="${palette.ink}">${esc(patternNames || (lang === 'vi' ? 'Tự cân bằng theo Tam Phương' : 'Balanced triad synthesis'))}</text>

    <text x="${centerX + centerW / 2}" y="${centerY + centerH - 22}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="11" fill="${palette.muted}">Minh Kính · ${lang === 'vi' ? 'Lưu niên' : 'Annual'} ${chart.activeAnnualYear} · ${lang === 'vi' ? 'Chiêm nghiệm tham khảo' : 'Contemplative reference'}</text>
  </g>
</svg>`;

  return { svg, width, height, bgColor: palette.bg };
}
