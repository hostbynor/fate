import { EARTHLY_BRANCHES, HEAVENLY_STEMS } from './lunar-utc7.ts';
import type { BaZiChart, FiveElement } from './types.ts';

export type BranchInteractionType =
  | 'tam_hop'
  | 'luc_hop'
  | 'luc_xung'
  | 'tuong_hinh'
  | 'tuong_hai';

export interface BranchInteraction {
  type: BranchInteractionType;
  labelVi: string;
  labelEn: string;
  tone: 'harmonious' | 'challenging';
  matchedPillarVi: string;
  matchedPillarEn: string;
  branches: string[];
}

export interface AnnualPillarDetail {
  year: number;
  age: number;
  stem: string;
  branch: string;
  element: FiveElement;
  tenGodVi: string;
  tenGodEn: string;
  interactions: BranchInteraction[];
}

const STEM_ELEMENT: Record<string, FiveElement> = {
  Giáp: 'Mộc',
  Ất: 'Mộc',
  Bính: 'Hỏa',
  Đinh: 'Hỏa',
  Mậu: 'Thổ',
  Kỷ: 'Thổ',
  Canh: 'Kim',
  Tân: 'Kim',
  Nhâm: 'Thủy',
  Quý: 'Thủy',
};

const STEM_POLARITY: Record<string, 'Dương' | 'Âm'> = {
  Giáp: 'Dương',
  Ất: 'Âm',
  Bính: 'Dương',
  Đinh: 'Âm',
  Mậu: 'Dương',
  Kỷ: 'Âm',
  Canh: 'Dương',
  Tân: 'Âm',
  Nhâm: 'Dương',
  Quý: 'Âm',
};

const GEN_CYCLE: FiveElement[] = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'];

function computeTenGod(dayStem: string, targetStem: string): { vi: string; en: string } {
  const dmEl = STEM_ELEMENT[dayStem] ?? 'Mộc';
  const tgtEl = STEM_ELEMENT[targetStem] ?? 'Mộc';
  const samePol = (STEM_POLARITY[dayStem] ?? 'Dương') === (STEM_POLARITY[targetStem] ?? 'Dương');

  const dmIdx = GEN_CYCLE.indexOf(dmEl);
  const tgtIdx = GEN_CYCLE.indexOf(tgtEl);
  const rel = ((tgtIdx - dmIdx) % 5 + 5) % 5;

  if (rel === 0) return samePol ? { vi: 'Tỷ Kiên', en: 'Friend' } : { vi: 'Kiếp Tài', en: 'Rob Wealth' };
  if (rel === 1) return samePol ? { vi: 'Thực Thần', en: 'Eating God' } : { vi: 'Thương Quan', en: 'Hurting Officer' };
  if (rel === 2) return samePol ? { vi: 'Thiên Tài', en: 'Indirect Wealth' } : { vi: 'Chính Tài', en: 'Direct Wealth' };
  if (rel === 3) return samePol ? { vi: 'Thất Sát', en: 'Seven Killings' } : { vi: 'Chính Quan', en: 'Direct Officer' };
  return samePol ? { vi: 'Thiên Ấn', en: 'Indirect Resource' } : { vi: 'Chính Ấn', en: 'Direct Resource' };
}

const LUC_HOP_PAIRS: Array<[string, string]> = [
  ['Tý', 'Sửu'],
  ['Dần', 'Hợi'],
  ['Mão', 'Tuất'],
  ['Thìn', 'Dậu'],
  ['Tỵ', 'Thân'],
  ['Ngọ', 'Mùi'],
];

const TAM_HOP_TRIADS: Array<{ branches: [string, string, string]; elementVi: string; elementEn: string }> = [
  { branches: ['Thân', 'Tý', 'Thìn'], elementVi: 'Thủy cục', elementEn: 'Water Frame' },
  { branches: ['Hợi', 'Mão', 'Mùi'], elementVi: 'Mộc cục', elementEn: 'Wood Frame' },
  { branches: ['Dần', 'Ngọ', 'Tuất'], elementVi: 'Hỏa cục', elementEn: 'Fire Frame' },
  { branches: ['Tỵ', 'Dậu', 'Sửu'], elementVi: 'Kim cục', elementEn: 'Metal Frame' },
];

const LUC_XUNG_PAIRS: Array<[string, string]> = [
  ['Tý', 'Ngọ'],
  ['Sửu', 'Mùi'],
  ['Dần', 'Thân'],
  ['Mão', 'Dậu'],
  ['Thìn', 'Tuất'],
  ['Tỵ', 'Hợi'],
];

const TUONG_HINH_PAIRS: Array<[string, string]> = [
  ['Tý', 'Mão'],
  ['Dần', 'Tỵ'],
  ['Tỵ', 'Thân'],
  ['Dần', 'Thân'],
  ['Sửu', 'Tuất'],
  ['Tuất', 'Mùi'],
  ['Sửu', 'Mùi'],
];

const SELF_PUNISHMENT_BRANCHES = new Set<string>(['Thìn', 'Ngọ', 'Dậu', 'Hợi']);

const LUC_HAI_PAIRS: Array<[string, string]> = [
  ['Tý', 'Mùi'],
  ['Sửu', 'Ngọ'],
  ['Dần', 'Tỵ'],
  ['Mão', 'Thìn'],
  ['Thân', 'Hợi'],
  ['Dậu', 'Tuất'],
];

function matchesPair(pairs: Array<[string, string]>, a: string, b: string): boolean {
  return pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

/**
 * Detects traditional Earthly Branch interactions between a transit branch (Annual/Luck Pillar)
 * and the natal Four Pillars (or Three Pillars when Hour is unknown).
 */
export function detectBranchInteractions(
  targetBranch: string,
  natalBranches: Array<{ branch: string; labelVi: string; labelEn: string }>,
): BranchInteraction[] {
  const results: BranchInteraction[] = [];
  const seenKeys = new Set<string>();

  const add = (item: BranchInteraction) => {
    const key = `${item.type}|${item.matchedPillarVi}|${item.branches.join('-')}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      results.push(item);
    }
  };

  // Check Tam Hop (Full Triad or Half Trine)
  const matchingTriad = TAM_HOP_TRIADS.find((t) => t.branches.includes(targetBranch));
  if (matchingTriad) {
    const otherNeeded = matchingTriad.branches.filter((b) => b !== targetBranch);
    const matchedNatal = natalBranches.filter((nb) => otherNeeded.includes(nb.branch));
    const distinctMatchedBranches = Array.from(new Set(matchedNatal.map((m) => m.branch)));

    if (distinctMatchedBranches.length === 2) {
      add({
        type: 'tam_hop',
        labelVi: `Tam Hợp (${matchingTriad.elementVi})`,
        labelEn: `Three Harmonies (${matchingTriad.elementEn})`,
        tone: 'harmonious',
        matchedPillarVi: matchedNatal.map((m) => m.labelVi).join(' + '),
        matchedPillarEn: matchedNatal.map((m) => m.labelEn).join(' + '),
        branches: [targetBranch, ...distinctMatchedBranches],
      });
    } else if (distinctMatchedBranches.length === 1) {
      const m = matchedNatal[0];
      add({
        type: 'tam_hop',
        labelVi: 'Tam Hợp',
        labelEn: 'Half Trine',
        tone: 'harmonious',
        matchedPillarVi: m.labelVi,
        matchedPillarEn: m.labelEn,
        branches: [targetBranch, m.branch],
      });
    }
  }

  for (const nb of natalBranches) {
    if (matchesPair(LUC_HOP_PAIRS, targetBranch, nb.branch)) {
      add({
        type: 'luc_hop',
        labelVi: 'Lục Hợp',
        labelEn: 'Six Harmonies',
        tone: 'harmonious',
        matchedPillarVi: nb.labelVi,
        matchedPillarEn: nb.labelEn,
        branches: [targetBranch, nb.branch],
      });
    }

    if (matchesPair(LUC_XUNG_PAIRS, targetBranch, nb.branch)) {
      add({
        type: 'luc_xung',
        labelVi: 'Lục Xung',
        labelEn: 'Clash',
        tone: 'challenging',
        matchedPillarVi: nb.labelVi,
        matchedPillarEn: nb.labelEn,
        branches: [targetBranch, nb.branch],
      });
    }

    if (
      matchesPair(TUONG_HINH_PAIRS, targetBranch, nb.branch) ||
      (targetBranch === nb.branch && SELF_PUNISHMENT_BRANCHES.has(targetBranch))
    ) {
      add({
        type: 'tuong_hinh',
        labelVi: 'Tương Hình',
        labelEn: 'Punishment',
        tone: 'challenging',
        matchedPillarVi: nb.labelVi,
        matchedPillarEn: nb.labelEn,
        branches: [targetBranch, nb.branch],
      });
    }

    if (matchesPair(LUC_HAI_PAIRS, targetBranch, nb.branch)) {
      add({
        type: 'tuong_hai',
        labelVi: 'Tương Hại',
        labelEn: 'Harm',
        tone: 'challenging',
        matchedPillarVi: nb.labelVi,
        matchedPillarEn: nb.labelEn,
        branches: [targetBranch, nb.branch],
      });
    }
  }

  return results;
}

/**
 * Expands a 10-year Luck Pillar into its 10 consecutive Annual Pillars (Lưu Niên),
 * computing each year's Stem, Branch, Ten God relative to the Day Master, and
 * natal Earthly Branch interactions.
 */
export function expandLuckPillarAnnuals(
  luckPillar: BaZiChart['luckPillars'][number],
  dayStem: string,
  natalPillars: BaZiChart['pillars'],
): AnnualPillarDetail[] {
  const stems = HEAVENLY_STEMS as readonly string[];
  const branches = EARTHLY_BRANCHES as readonly string[];

  const natalBranches: Array<{ branch: string; labelVi: string; labelEn: string }> = [
    { branch: natalPillars.year.branch, labelVi: 'Trụ Năm', labelEn: 'Year' },
    { branch: natalPillars.month.branch, labelVi: 'Trụ Tháng', labelEn: 'Month' },
    { branch: natalPillars.day.branch, labelVi: 'Trụ Ngày', labelEn: 'Day' },
  ];
  if (natalPillars.hour) {
    natalBranches.push({
      branch: natalPillars.hour.branch,
      labelVi: 'Trụ Giờ',
      labelEn: 'Hour',
    });
  }

  return Array.from({ length: 10 }, (_, offset) => {
    const year = luckPillar.startYear + offset;
    const age = luckPillar.startAge + offset;
    const stemIdx = ((year + 6) % 10 + 10) % 10;
    const branchIdx = ((year + 8) % 12 + 12) % 12;
    const stem = stems[stemIdx];
    const branch = branches[branchIdx];
    const tg = computeTenGod(dayStem, stem);

    return {
      year,
      age,
      stem,
      branch,
      element: STEM_ELEMENT[stem] ?? 'Mộc',
      tenGodVi: tg.vi,
      tenGodEn: tg.en,
      interactions: detectBranchInteractions(branch, natalBranches),
    };
  });
}
