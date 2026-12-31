import { SolarTime } from 'tyme4ts';
import { EARTHLY_BRANCHES, HEAVENLY_STEMS } from './lunar-utc7.ts';
import type { BaZiChart, BaZiPillar, BirthInput, FiveElement, LateZiMode } from './types.ts';

const CN_STEM_TO_VI: Record<string, string> = {
  甲: 'Giáp', 乙: 'Ất', 丙: 'Bính', 丁: 'Đinh', 戊: 'Mậu',
  己: 'Kỷ', 庚: 'Canh', 辛: 'Tân', 壬: 'Nhâm', 癸: 'Quý',
};

const CN_BRANCH_TO_VI: Record<string, string> = {
  子: 'Tý', 丑: 'Sửu', 寅: 'Dần', 卯: 'Mão', 辰: 'Thìn', 巳: 'Tỵ',
  午: 'Ngọ', 未: 'Mùi', 申: 'Thân', 酉: 'Dậu', 戌: 'Tuất', 亥: 'Hợi',
};

const CN_TERM_TO_VI: Record<string, { vi: string; en: string }> = {
  小寒: { vi: 'Tiểu Hàn', en: 'Minor Cold' },
  大寒: { vi: 'Đại Hàn', en: 'Major Cold' },
  立春: { vi: 'Lập Xuân', en: 'Start of Spring' },
  雨水: { vi: 'Vũ Thủy', en: 'Rain Water' },
  惊蛰: { vi: 'Kinh Trập', en: 'Awakening of Insects' },
  春分: { vi: 'Xuân Phân', en: 'Vernal Equinox' },
  清明: { vi: 'Thanh Minh', en: 'Pure Brightness' },
  谷雨: { vi: 'Cốc Vũ', en: 'Grain Rain' },
  立夏: { vi: 'Lập Hạ', en: 'Start of Summer' },
  小满: { vi: 'Tiểu Mãn', en: 'Grain Buds' },
  芒种: { vi: 'Mang Chủng', en: 'Grain in Ear' },
  夏至: { vi: 'Hạ Chí', en: 'Summer Solstice' },
  小暑: { vi: 'Tiểu Thử', en: 'Minor Heat' },
  大暑: { vi: 'Đại Thử', en: 'Major Heat' },
  立秋: { vi: 'Lập Thu', en: 'Start of Autumn' },
  处暑: { vi: 'Xử Thử', en: 'End of Heat' },
  白露: { vi: 'Bạch Lộ', en: 'White Dew' },
  秋分: { vi: 'Thu Phân', en: 'Autumnal Equinox' },
  寒露: { vi: 'Hàn Lộ', en: 'Cold Dew' },
  霜降: { vi: 'Sương Giáng', en: 'Frost Descent' },
  立冬: { vi: 'Lập Đông', en: 'Start of Winter' },
  小雪: { vi: 'Tiểu Tuyết', en: 'Minor Snow' },
  大雪: { vi: 'Đại Tuyết', en: 'Major Snow' },
  冬至: { vi: 'Đông Chí', en: 'Winter Solstice' },
};

const STEM_ELEMENT: Record<string, FiveElement> = {
  Giáp: 'Mộc', Ất: 'Mộc', Bính: 'Hỏa', Đinh: 'Hỏa', Mậu: 'Thổ',
  Kỷ: 'Thổ', Canh: 'Kim', Tân: 'Kim', Nhâm: 'Thủy', Quý: 'Thủy',
};

const STEM_POLARITY: Record<string, 'Dương' | 'Âm'> = {
  Giáp: 'Dương', Ất: 'Âm', Bính: 'Dương', Đinh: 'Âm', Mậu: 'Dương',
  Kỷ: 'Âm', Canh: 'Dương', Tân: 'Âm', Nhâm: 'Dương', Quý: 'Âm',
};

const BRANCH_ELEMENT: Record<string, FiveElement> = {
  Tý: 'Thủy', Sửu: 'Thổ', Dần: 'Mộc', Mão: 'Mộc', Thìn: 'Thổ', Tỵ: 'Hỏa',
  Ngọ: 'Hỏa', Mùi: 'Thổ', Thân: 'Kim', Dậu: 'Kim', Tuất: 'Thổ', Hợi: 'Thủy',
};

const ELEMENT_EN: Record<FiveElement, string> = {
  Kim: 'Metal', Mộc: 'Wood', Thủy: 'Water', Hỏa: 'Fire', Thổ: 'Earth',
};

const HIDDEN_STEMS: Record<
  string,
  Array<{ stem: string; role: 'Bản khí' | 'Trung khí' | 'Dư khí'; weight: number }>
> = {
  Tý: [{ stem: 'Quý', role: 'Bản khí', weight: 1.0 }],
  Sửu: [
    { stem: 'Kỷ', role: 'Bản khí', weight: 0.6 },
    { stem: 'Quý', role: 'Trung khí', weight: 0.3 },
    { stem: 'Tân', role: 'Dư khí', weight: 0.1 },
  ],
  Dần: [
    { stem: 'Giáp', role: 'Bản khí', weight: 0.6 },
    { stem: 'Bính', role: 'Trung khí', weight: 0.3 },
    { stem: 'Mậu', role: 'Dư khí', weight: 0.1 },
  ],
  Mão: [{ stem: 'Ất', role: 'Bản khí', weight: 1.0 }],
  Thìn: [
    { stem: 'Mậu', role: 'Bản khí', weight: 0.6 },
    { stem: 'Ất', role: 'Trung khí', weight: 0.3 },
    { stem: 'Quý', role: 'Dư khí', weight: 0.1 },
  ],
  Tỵ: [
    { stem: 'Bính', role: 'Bản khí', weight: 0.6 },
    { stem: 'Canh', role: 'Trung khí', weight: 0.3 },
    { stem: 'Mậu', role: 'Dư khí', weight: 0.1 },
  ],
  Ngọ: [
    { stem: 'Đinh', role: 'Bản khí', weight: 0.7 },
    { stem: 'Kỷ', role: 'Trung khí', weight: 0.3 },
  ],
  Mùi: [
    { stem: 'Kỷ', role: 'Bản khí', weight: 0.6 },
    { stem: 'Đinh', role: 'Trung khí', weight: 0.3 },
    { stem: 'Ất', role: 'Dư khí', weight: 0.1 },
  ],
  Thân: [
    { stem: 'Canh', role: 'Bản khí', weight: 0.6 },
    { stem: 'Nhâm', role: 'Trung khí', weight: 0.3 },
    { stem: 'Mậu', role: 'Dư khí', weight: 0.1 },
  ],
  Dậu: [{ stem: 'Tân', role: 'Bản khí', weight: 1.0 }],
  Tuất: [
    { stem: 'Mậu', role: 'Bản khí', weight: 0.6 },
    { stem: 'Tân', role: 'Trung khí', weight: 0.3 },
    { stem: 'Đinh', role: 'Dư khí', weight: 0.1 },
  ],
  Hợi: [
    { stem: 'Nhâm', role: 'Bản khí', weight: 0.7 },
    { stem: 'Giáp', role: 'Trung khí', weight: 0.3 },
  ],
};

const GEN_CYCLE: FiveElement[] = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'];

function getTenGod(dayStem: string, targetStem: string): { vi: string; en: string } {
  const dmEl = STEM_ELEMENT[dayStem];
  const tgtEl = STEM_ELEMENT[targetStem];
  const samePol = STEM_POLARITY[dayStem] === STEM_POLARITY[targetStem];

  const dmIdx = GEN_CYCLE.indexOf(dmEl);
  const tgtIdx = GEN_CYCLE.indexOf(tgtEl);
  const rel = ((tgtIdx - dmIdx) % 5 + 5) % 5;

  if (rel === 0) return samePol ? { vi: 'Tỷ Kiên', en: 'Friend (Bi Jian)' } : { vi: 'Kiếp Tài', en: 'Rob Wealth (Jie Cai)' };
  if (rel === 1) return samePol ? { vi: 'Thực Thần', en: 'Eating God (Shi Shen)' } : { vi: 'Thương Quan', en: 'Hurting Officer (Shang Guan)' };
  if (rel === 2) return samePol ? { vi: 'Thiên Tài', en: 'Indirect Wealth (Pian Cai)' } : { vi: 'Chính Tài', en: 'Direct Wealth (Zheng Cai)' };
  if (rel === 3) return samePol ? { vi: 'Thất Sát', en: 'Seven Killings (Qi Sha)' } : { vi: 'Chính Quan', en: 'Direct Officer (Zheng Guan)' };
  return samePol ? { vi: 'Thiên Ấn', en: 'Indirect Resource (Pian Yin)' } : { vi: 'Chính Ấn', en: 'Direct Resource (Zheng Yin)' };
}

function computeEquationOfTimeMinutes(year: number, month: number, day: number): number {
  const startOfYear = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  const dayOfYear = Math.floor((current - startOfYear) / 86400_000) + 1;
  const B = ((2 * Math.PI) / 365) * (dayOfYear - 81);
  return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
}

const NAP_AM_60_VI = [
  'Hải Trung Kim', 'Lư Trung Hỏa', 'Đại Lâm Mộc', 'Lộ Bàng Thổ', 'Kiếm Phong Kim',
  'Sơn Đầu Hỏa', 'Giản Hạ Thủy', 'Thành Đầu Thổ', 'Bạch Lạp Kim', 'Dương Liễu Mộc',
  'Tuyền Trung Thủy', 'Ốc Thượng Thổ', 'Tích Lịch Hỏa', 'Tùng Bách Mộc', 'Trường Lưu Thủy',
  'Sa Trung Kim', 'Sơn Hạ Hỏa', 'Bình Địa Mộc', 'Bích Thượng Thổ', 'Kim Bạch Kim',
  'Phúc Đăng Hỏa', 'Thiên Hà Thủy', 'Đại Trạch Thổ', 'Thoa Xuyến Kim', 'Tang Đố Mộc',
  'Đại Khê Thủy', 'Sa Trung Thổ', 'Thiên Thượng Hỏa', 'Thạch Lựu Mộc', 'Đại Hải Thủy',
];

function getNapAmVi(stem: string, branch: string): string {
  const sIdx = HEAVENLY_STEMS.indexOf(stem as (typeof HEAVENLY_STEMS)[number]);
  const bIdx = EARTHLY_BRANCHES.indexOf(branch as (typeof EARTHLY_BRANCHES)[number]);
  for (let i = 0; i < 60; i++) {
    if (i % 10 === sIdx && i % 12 === bIdx) {
      return NAP_AM_60_VI[Math.floor(i / 2)];
    }
  }
  return 'Hải Trung Kim';
}

function buildPillar(
  labelVi: string,
  labelEn: string,
  stem: string,
  branch: string,
  dayStem: string,
  isDayPillar = false,
): BaZiPillar {
  const tg = isDayPillar ? { vi: 'Nhật Chủ', en: 'Day Master' } : getTenGod(dayStem, stem);
  const hidden = (HIDDEN_STEMS[branch] ?? []).map((h) => {
    const hTg = getTenGod(dayStem, h.stem);
    return {
      stem: h.stem,
      element: STEM_ELEMENT[h.stem],
      tenGodVi: hTg.vi,
      tenGodEn: hTg.en,
      role: h.role,
      weight: h.weight,
    };
  });

  return {
    labelVi,
    labelEn,
    stem,
    stemElement: STEM_ELEMENT[stem],
    stemPolarity: STEM_POLARITY[stem],
    branch,
    branchElement: BRANCH_ELEMENT[branch],
    tenGodVi: tg.vi,
    tenGodEn: tg.en,
    hiddenStems: hidden,
    napAmVi: getNapAmVi(stem, branch),
  };
}

export function calculateBaZiChart(
  input: BirthInput,
  lateZiMode: LateZiMode = 'next_day',
): BaZiChart {
  const [yStr, mStr, dStr] = input.birthDate.split('-');
  const year = Number(yStr) || 1996;
  const month = Number(mStr) || 8;
  const day = Number(dStr) || 18;

  const warnings: Array<{ vi: string; en: string }> = [];
  let civilHour = 12;
  let civilMin = 0;

  if (input.birthTimeKnown && input.birthTime) {
    const [hStr, minStr] = input.birthTime.split(':');
    civilHour = Number(hStr) || 0;
    civilMin = Number(minStr) || 0;
  } else {
    warnings.push({
      vi: 'Không rõ giờ sinh — hệ thống tự động lập Tam Trụ (Năm – Tháng – Ngày) chuẩn xác và ẩn Trụ Giờ để tránh sai lệch Dụng Thần.',
      en: 'Birth time unknown — rendered in Three-Pillar (Tam Trụ) mode without guessing the Hour Pillar.',
    });
  }

  const standardMeridian = input.timezoneOffset * 15;
  const longitudeOffsetMin = (input.longitude - standardMeridian) * 4;
  const equationOfTimeMin = computeEquationOfTimeMinutes(year, month, day);
  const totalDeltaMin = longitudeOffsetMin + equationOfTimeMin;

  const civilUtcMs = Date.UTC(year, month - 1, day, civilHour, civilMin, 0);
  const solarMs = civilUtcMs + Math.round(totalDeltaMin * 60_000);
  const solarDate = new Date(solarMs);

  const sYear = solarDate.getUTCFullYear();
  const sMonth = solarDate.getUTCMonth() + 1;
  const sDay = solarDate.getUTCDate();
  const sHour = solarDate.getUTCHours();
  const sMin = solarDate.getUTCMinutes();

  const fmtTime = (h: number, m: number) =>
    `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

  const solarTime = SolarTime.fromYmdHms(sYear, sMonth, sDay, sHour, sMin, 0);
  const eightChar = solarTime.getLunarHour().getEightChar();

  const toViPair = (cnSixty: string): [string, string] => {
    const chars = Array.from(cnSixty);
    return [CN_STEM_TO_VI[chars[0]] ?? 'Giáp', CN_BRANCH_TO_VI[chars[1]] ?? 'Tý'];
  };

  const [yStem, yBranch] = toViPair(eightChar.getYear().getName());
  const [mStem, mBranch] = toViPair(eightChar.getMonth().getName());
  let [dStem, dBranch] = toViPair(eightChar.getDay().getName());
  const [hStem, hBranch] = toViPair(eightChar.getHour().getName());

  if (input.birthTimeKnown && sHour === 23 && lateZiMode === 'same_day') {
    const prevSolar = SolarTime.fromYmdHms(sYear, sMonth, sDay, 22, 0, 0);
    [dStem, dBranch] = toViPair(prevSolar.getLunarHour().getEightChar().getDay().getName());
    warnings.push({
      vi: 'Sinh vào giờ Dạ Tý (23:00–23:59) theo giờ Mặt Trời Thực — đang giữ Nhật Chủ thuộc ngày cũ theo tùy chọn người dùng.',
      en: 'Born during Late Zi hour (23:00–23:59 True Solar Time) — keeping same-day Day Pillar as configured.',
    });
  }

  const term = solarTime.getTerm();
  const nextTerm = term.next(1);
  const termInfo = CN_TERM_TO_VI[term.getName()] ?? { vi: term.getName(), en: term.getName() };
  const nextTermInfo = CN_TERM_TO_VI[nextTerm.getName()] ?? { vi: nextTerm.getName(), en: nextTerm.getName() };

  const nextTermJulian = nextTerm.getJulianDay().getDay();
  const currJulian = solarTime.getJulianDay().getDay();
  const daysToBoundary = Math.max(0, Math.round((nextTermJulian - currJulian) * 10) / 10);

  const yearPillar = buildPillar('Trụ Năm', 'Year Pillar', yStem, yBranch, dStem);
  const monthPillar = buildPillar('Trụ Tháng', 'Month Pillar', mStem, mBranch, dStem);
  const dayPillar = buildPillar('Trụ Ngày', 'Day Pillar', dStem, dBranch, dStem, true);
  const hourPillar = input.birthTimeKnown
    ? buildPillar('Trụ Giờ', 'Hour Pillar', hStem, hBranch, dStem)
    : null;

  const scores: Record<FiveElement, number> = { Kim: 0, Mộc: 0, Thủy: 0, Hỏa: 0, Thổ: 0 };
  const addPillarWeights = (p: BaZiPillar, stemWeight: number, branchWeight: number) => {
    scores[p.stemElement] += stemWeight;
    for (const h of p.hiddenStems) {
      scores[h.element] += branchWeight * h.weight;
    }
  };

  addPillarWeights(yearPillar, 10, 12);
  addPillarWeights(monthPillar, 12, 36);
  addPillarWeights(dayPillar, 12, 18);
  if (hourPillar) {
    addPillarWeights(hourPillar, 10, 14);
  }

  const totalScore = Object.values(scores).reduce((a, b) => a + b, 0) || 1;
  const elementsBreakdown = (['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'] as FiveElement[]).map((el) => ({
    element: el,
    elementEn: ELEMENT_EN[el],
    score: Math.round(scores[el] * 10) / 10,
    percentage: Math.round((scores[el] / totalScore) * 1000) / 10,
  }));

  const dmElement = dayPillar.stemElement;
  const dmIdx = GEN_CYCLE.indexOf(dmElement);
  const resourceElement = GEN_CYCLE[(dmIdx + 4) % 5];
  const outputElement = GEN_CYCLE[(dmIdx + 1) % 5];
  const wealthElement = GEN_CYCLE[(dmIdx + 2) % 5];
  const officerElement = GEN_CYCLE[(dmIdx + 3) % 5];

  const supportScore = scores[dmElement] + scores[resourceElement];
  const strengthScore = Math.round((supportScore / totalScore) * 100);

  const monthMainEl = monthPillar.hiddenStems[0]?.element ?? monthPillar.branchElement;
  const dacLenh = monthMainEl === dmElement || monthMainEl === resourceElement;
  const allBranches = [yearPillar, monthPillar, dayPillar, ...(hourPillar ? [hourPillar] : [])];
  const rootCount = allBranches.filter((p) =>
    p.hiddenStems.some((h) => h.element === dmElement),
  ).length;
  const dacDia = rootCount >= 2;
  const dacThe = supportScore >= totalScore * 0.45;

  let strengthLevelVi: BaZiChart['dayMaster']['strengthLevelVi'] = 'Trung Hòa';
  let strengthLevelEn: BaZiChart['dayMaster']['strengthLevelEn'] = 'Balanced';
  if (strengthScore >= 72) {
    strengthLevelVi = 'Rất Vượng';
    strengthLevelEn = 'Very Strong';
  } else if (strengthScore >= 55) {
    strengthLevelVi = 'Vượng';
    strengthLevelEn = 'Strong';
  } else if (strengthScore <= 24) {
    strengthLevelVi = 'Rất Nhược';
    strengthLevelEn = 'Very Weak';
  } else if (strengthScore <= 44) {
    strengthLevelVi = 'Nhược';
    strengthLevelEn = 'Weak';
  }

  const isWinter = ['Hợi', 'Tý', 'Sửu'].includes(monthPillar.branch);
  const isSummer = ['Tỵ', 'Ngọ', 'Mùi'].includes(monthPillar.branch);

  let methodVi = '';
  let methodEn = '';
  let dungThan: FiveElement[] = [];
  let hyThan: FiveElement[] = [];
  let kyThan: FiveElement[] = [];
  let rationaleVi = '';
  let rationaleEn = '';

  if (strengthScore >= 78) {
    methodVi = 'Chuyên Vượng (Thuận thế cực vượng)';
    methodEn = 'Dominant Strength (Zhuan Wang)';
    dungThan = [dmElement, outputElement];
    hyThan = [resourceElement];
    kyThan = [officerElement];
    rationaleVi = `Nhật chủ ${dayPillar.stem} (${dmElement}) đạt điểm cực vượng (${strengthScore}%), thuận theo thế vượng dùng Tỷ/Thực tiết tú và tránh Quan Sát nghịch xung.`;
    rationaleEn = `Day Master ${dayPillar.stem} (${ELEMENT_EN[dmElement]}) is exceedingly dominant (${strengthScore}%); following its momentum via Peer and Output elements avoids destructive clashes.`;
  } else if (strengthScore <= 18) {
    methodVi = 'Tòng Cách (Thuận theo thế cục áp đảo)';
    methodEn = 'Follow Chart (Cong Ge)';
    const strongestEl = [...elementsBreakdown].sort((a, b) => b.score - a.score)[0].element;
    dungThan = [strongestEl];
    hyThan = [GEN_CYCLE[(GEN_CYCLE.indexOf(strongestEl) + 1) % 5]];
    kyThan = [dmElement, resourceElement];
    rationaleVi = `Nhật chủ ${dayPillar.stem} (${dmElement}) quá nhược (${strengthScore}%), khí thế cục nghiêng hẳn về ${strongestEl} nên ưu tiên thuận thế.`;
    rationaleEn = `Day Master ${dayPillar.stem} (${ELEMENT_EN[dmElement]}) is very weak (${strengthScore}%); harmonizing with the dominant ${ELEMENT_EN[strongestEl]} force yields better flow.`;
  } else if (isWinter && scores.Hỏa < totalScore * 0.12) {
    methodVi = 'Điều Hậu (Cùng Thông Bảo Giám — Sưởi ấm mùa Đông)';
    methodEn = 'Climate Regulation (Tiao Hou — Winter Warmth)';
    dungThan = ['Hỏa'];
    hyThan = (['Mộc', strengthScore < 50 ? dmElement : outputElement] as FiveElement[]).filter(
      (v, i, a) => a.indexOf(v) === i,
    );
    kyThan = ['Thủy', 'Kim'];
    rationaleVi = `Sinh vào tiết mùa Đông (${monthPillar.branch}) khí hàn thấp mà Hỏa suy, trước hết cần Hỏa điều hậu sưởi ấm cục diện, kế đến dùng Mộc sinh Hỏa.`;
    rationaleEn = `Born in winter (${monthPillar.branch}) with scarce Fire; warming the chart with Fire (supported by Wood) takes priority under Tiao Hou climate regulation.`;
  } else if (isSummer && scores.Thủy < totalScore * 0.12) {
    methodVi = 'Điều Hậu (Cùng Thông Bảo Giám — Nhuận mát mùa Hạ)';
    methodEn = 'Climate Regulation (Tiao Hou — Summer Cooling)';
    dungThan = ['Thủy'];
    hyThan = (['Kim', strengthScore < 50 ? dmElement : wealthElement] as FiveElement[]).filter(
      (v, i, a) => a.indexOf(v) === i,
    );
    kyThan = ['Hỏa', 'Thổ'];
    rationaleVi = `Sinh vào tiết mùa Hạ (${monthPillar.branch}) khí viêm táo mà Thủy thiếu, ưu tiên Thủy điều hậu nhuận cục kết hợp Kim phát nguồn Thủy.`;
    rationaleEn = `Born in summer (${monthPillar.branch}) with scarce Water; cooling the chart with Water (sourced by Metal) takes priority under Tiao Hou climate regulation.`;
  } else if (strengthScore >= 55) {
    methodVi = 'Phù Ức (Thân Vượng dùng Khắc / Tiết / Hao)';
    methodEn = 'Support & Restraint (Strong Day Master)';
    dungThan = [outputElement, wealthElement];
    hyThan = [officerElement];
    kyThan = [resourceElement, dmElement];
    rationaleVi = `Nhật chủ ${dayPillar.stem} (${dmElement}) thiên Vượng (${strengthScore}%), nên dùng ${outputElement} (Thực Thương) tiết tú, ${wealthElement} (Tài) và ${officerElement} (Quan Sát) để cân bằng.`;
    rationaleEn = `Day Master ${dayPillar.stem} (${ELEMENT_EN[dmElement]}) leans strong (${strengthScore}%); Output (${ELEMENT_EN[outputElement]}), Wealth (${ELEMENT_EN[wealthElement]}), and Control (${ELEMENT_EN[officerElement]}) restore balance.`;
  } else {
    methodVi = 'Phù Ức (Thân Nhược dùng Sinh / Trợ)';
    methodEn = 'Support & Restraint (Weak Day Master)';
    dungThan = [resourceElement, dmElement];
    hyThan = [dmElement];
    kyThan = [officerElement, wealthElement];
    rationaleVi = `Nhật chủ ${dayPillar.stem} (${dmElement}) ở ngưỡng ${strengthLevelVi} (${strengthScore}%), ưu tiên ${resourceElement} (Ấn tinh) tương sinh và ${dmElement} (Tỷ Kiếp) tương trợ.`;
    rationaleEn = `Day Master ${dayPillar.stem} (${ELEMENT_EN[dmElement]}) is ${strengthLevelEn} (${strengthScore}%); Resource (${ELEMENT_EN[resourceElement]}) and Peer (${ELEMENT_EN[dmElement]}) nourish balance.`;
  }

  const isYangYear = STEM_POLARITY[yearPillar.stem] === 'Dương';
  const forwardLuck = (isYangYear && input.gender === 'male') || (!isYangYear && input.gender === 'female');
  const startAge = Math.max(1, Math.min(10, Math.round(daysToBoundary / 3)));

  const mStemIdx = HEAVENLY_STEMS.indexOf(monthPillar.stem as (typeof HEAVENLY_STEMS)[number]);
  const mBranchIdx = EARTHLY_BRANCHES.indexOf(monthPillar.branch as (typeof EARTHLY_BRANCHES)[number]);

  const luckPillars = Array.from({ length: 8 }, (_, idx) => {
    const step = forwardLuck ? idx + 1 : -(idx + 1);
    const sIdx = ((mStemIdx + step) % 10 + 10) % 10;
    const bIdx = ((mBranchIdx + step) % 12 + 12) % 12;
    const lpStem = HEAVENLY_STEMS[sIdx];
    const lpBranch = EARTHLY_BRANCHES[bIdx];
    const ageStart = startAge + idx * 10;
    return {
      index: idx + 1,
      startAge: ageStart,
      endAge: ageStart + 9,
      startYear: year + ageStart,
      stem: lpStem,
      branch: lpBranch,
      element: STEM_ELEMENT[lpStem],
      tenGodVi: getTenGod(dStem, lpStem).vi,
    };
  });

  const nowYear = new Date().getFullYear();
  const annStem = HEAVENLY_STEMS[((nowYear + 6) % 10 + 10) % 10];
  const annBranch = EARTHLY_BRANCHES[((nowYear + 8) % 12 + 12) % 12];

  return {
    input,
    lateZiMode,
    trueSolarTime: {
      civilTimeStr: input.birthTimeKnown ? fmtTime(civilHour, civilMin) : '—',
      trueSolarTimeStr: input.birthTimeKnown ? fmtTime(sHour, sMin) : '—',
      longitudeOffsetMin: Math.round(longitudeOffsetMin * 10) / 10,
      equationOfTimeMin: Math.round(equationOfTimeMin * 10) / 10,
      totalDeltaMin: Math.round(totalDeltaMin * 10) / 10,
    },
    solarTermInfo: {
      currentTermVi: termInfo.vi,
      currentTermEn: termInfo.en,
      nextTermVi: nextTermInfo.vi,
      daysToBoundary,
    },
    pillars: {
      year: yearPillar,
      month: monthPillar,
      day: dayPillar,
      hour: hourPillar,
    },
    dayMaster: {
      stem: dStem,
      element: dmElement,
      polarity: dayPillar.stemPolarity,
      strengthScore,
      strengthLevelVi,
      strengthLevelEn,
      dacLenh,
      dacDia,
      dacThe,
    },
    elementsBreakdown,
    usefulGod: {
      methodVi,
      methodEn,
      dungThan,
      hyThan,
      kyThan,
      rationaleVi,
      rationaleEn,
    },
    luckPillars,
    currentAnnualPillar: {
      year: nowYear,
      stem: annStem,
      branch: annBranch,
      tenGodVi: getTenGod(dStem, annStem).vi,
    },
    warnings,
  };
}
