import { convertSolarToLunar, EARTHLY_BRANCHES, HEAVENLY_STEMS } from './lunar-utc7.ts';
import { detectZiWeiPatterns } from './ziwei-patterns.ts';
import type {
  BirthInput,
  FiveElement,
  ZiWeiChart,
  ZiWeiChartOptions,
  ZiWeiMutagen,
  ZiWeiMutagenEntry,
  ZiWeiPalace,
  ZiWeiSchool,
  ZiWeiSchoolConfig,
  ZiWeiStar,
} from './types.ts';

const PALACE_NAMES_VI = [
  'Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc',
  'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ',
];

const PALACE_NAMES_EN = [
  'Life', 'Parents', 'Fortune', 'Property', 'Career', 'Allies',
  'Travel', 'Health', 'Wealth', 'Children', 'Spouse', 'Siblings',
];

const BRANCH_GRID_POS: Array<{ row: number; col: number }> = [
  { row: 3, col: 2 }, // 0 Tý
  { row: 3, col: 1 }, // 1 Sửu
  { row: 3, col: 0 }, // 2 Dần
  { row: 2, col: 0 }, // 3 Mão
  { row: 1, col: 0 }, // 4 Thìn
  { row: 0, col: 0 }, // 5 Tỵ
  { row: 0, col: 1 }, // 6 Ngọ
  { row: 0, col: 2 }, // 7 Mùi
  { row: 0, col: 3 }, // 8 Thân
  { row: 1, col: 3 }, // 9 Dậu
  { row: 2, col: 3 }, // 10 Tuất
  { row: 3, col: 3 }, // 11 Hợi
];

const STAR_META: Record<
  string,
  { nameEn: string; element: FiveElement; category: ZiWeiStar['category'] }
> = {
  'Tử Vi': { nameEn: 'Zi Wei (Emperor)', element: 'Thổ', category: 'major' },
  'Thiên Cơ': { nameEn: 'Tian Ji (Advisor)', element: 'Mộc', category: 'major' },
  'Thái Dương': { nameEn: 'Tai Yang (Sun)', element: 'Hỏa', category: 'major' },
  'Vũ Khúc': { nameEn: 'Wu Qu (Finance)', element: 'Kim', category: 'major' },
  'Thiên Đồng': { nameEn: 'Tian Tong (Harmony)', element: 'Thủy', category: 'major' },
  'Liêm Trinh': { nameEn: 'Lian Zhen (Discipline)', element: 'Hỏa', category: 'major' },
  'Thiên Phủ': { nameEn: 'Tian Fu (Treasury)', element: 'Thổ', category: 'major' },
  'Thái Âm': { nameEn: 'Tai Yin (Moon)', element: 'Thủy', category: 'major' },
  'Tham Lang': { nameEn: 'Tan Lang (Desire)', element: 'Thủy', category: 'major' },
  'Cự Môn': { nameEn: 'Ju Men (Eloquence)', element: 'Thủy', category: 'major' },
  'Thiên Tướng': { nameEn: 'Tian Xiang (Seal)', element: 'Thủy', category: 'major' },
  'Thiên Lương': { nameEn: 'Tian Liang (Shelter)', element: 'Mộc', category: 'major' },
  'Thất Sát': { nameEn: 'Qi Sha (General)', element: 'Kim', category: 'major' },
  'Phá Quân': { nameEn: 'Po Jun (Pioneer)', element: 'Thủy', category: 'major' },
  'Tả Phù': { nameEn: 'Zuo Fu (Left Aid)', element: 'Thổ', category: 'auspicious' },
  'Hữu Bật': { nameEn: 'You Bi (Right Aid)', element: 'Thủy', category: 'auspicious' },
  'Văn Xương': { nameEn: 'Wen Chang (Letters)', element: 'Kim', category: 'auspicious' },
  'Văn Khúc': { nameEn: 'Wen Qu (Arts)', element: 'Thủy', category: 'auspicious' },
  'Thiên Khôi': { nameEn: 'Tian Kui (Noble Yin)', element: 'Hỏa', category: 'auspicious' },
  'Thiên Việt': { nameEn: 'Tian Yue (Noble Yang)', element: 'Hỏa', category: 'auspicious' },
  'Lộc Tồn': { nameEn: 'Lu Cun (Prosperity)', element: 'Thổ', category: 'auspicious' },
  'Thiên Mã': { nameEn: 'Tian Ma (Voyage)', element: 'Hỏa', category: 'auspicious' },
  'Kình Dương': { nameEn: 'Qing Yang (Blade)', element: 'Kim', category: 'malefic' },
  'Đà La': { nameEn: 'Tuo Luo (Hinder)', element: 'Kim', category: 'malefic' },
  'Địa Không': { nameEn: 'Di Kong (Void)', element: 'Hỏa', category: 'malefic' },
  'Địa Kiếp': { nameEn: 'Di Jie (Loss)', element: 'Hỏa', category: 'malefic' },
  'Hỏa Tinh': { nameEn: 'Huo Xing (Fire Star)', element: 'Hỏa', category: 'malefic' },
  'Linh Tinh': { nameEn: 'Ling Xing (Bell Star)', element: 'Hỏa', category: 'malefic' },
  'Hồng Loan': { nameEn: 'Hong Luan (Romance)', element: 'Thủy', category: 'auxiliary' },
  'Thiên Hỷ': { nameEn: 'Tian Xi (Joy)', element: 'Thủy', category: 'auxiliary' },
  'Đào Hoa': { nameEn: 'Tao Hua (Peach Blossom)', element: 'Mộc', category: 'auxiliary' },
  'Cô Thần': { nameEn: 'Gu Chen (Solitude)', element: 'Thổ', category: 'auxiliary' },
  'Quả Tú': { nameEn: 'Gua Su (Aloneness)', element: 'Thổ', category: 'auxiliary' },
};

const BRIGHTNESS_MAP: Record<string, Array<'Miếu' | 'Vượng' | 'Đắc' | 'Bình' | 'Hãm'>> = {
  'Tử Vi': ['Bình', 'Miếu', 'Miếu', 'Vượng', 'Đắc', 'Vượng', 'Miếu', 'Miếu', 'Vượng', 'Bình', 'Đắc', 'Vượng'],
  'Thiên Cơ': ['Miếu', 'Hãm', 'Vượng', 'Miếu', 'Vượng', 'Bình', 'Miếu', 'Hãm', 'Vượng', 'Miếu', 'Vượng', 'Bình'],
  'Thái Dương': ['Hãm', 'Hãm', 'Vượng', 'Miếu', 'Vượng', 'Vượng', 'Miếu', 'Đắc', 'Bình', 'Hãm', 'Hãm', 'Hãm'],
  'Vũ Khúc': ['Vượng', 'Miếu', 'Đắc', 'Bình', 'Miếu', 'Bình', 'Vượng', 'Miếu', 'Đắc', 'Bình', 'Miếu', 'Bình'],
  'Thiên Đồng': ['Vượng', 'Hãm', 'Đắc', 'Miếu', 'Bình', 'Miếu', 'Hãm', 'Hãm', 'Vượng', 'Bình', 'Bình', 'Miếu'],
  'Liêm Trinh': ['Bình', 'Đắc', 'Miếu', 'Bình', 'Vượng', 'Hãm', 'Bình', 'Đắc', 'Miếu', 'Bình', 'Vượng', 'Hãm'],
  'Thiên Phủ': ['Miếu', 'Miếu', 'Miếu', 'Đắc', 'Miếu', 'Đắc', 'Vượng', 'Miếu', 'Đắc', 'Bình', 'Miếu', 'Đắc'],
  'Thái Âm': ['Miếu', 'Miếu', 'Hãm', 'Hãm', 'Hãm', 'Hãm', 'Hãm', 'Bình', 'Đắc', 'Vượng', 'Vượng', 'Miếu'],
  'Tham Lang': ['Vượng', 'Miếu', 'Bình', 'Đắc', 'Miếu', 'Hãm', 'Vượng', 'Miếu', 'Bình', 'Đắc', 'Miếu', 'Hãm'],
  'Cự Môn': ['Vượng', 'Hãm', 'Miếu', 'Miếu', 'Hãm', 'Bình', 'Vượng', 'Hãm', 'Miếu', 'Miếu', 'Hãm', 'Bình'],
  'Thiên Tướng': ['Miếu', 'Miếu', 'Miếu', 'Hãm', 'Vượng', 'Đắc', 'Vượng', 'Đắc', 'Miếu', 'Hãm', 'Đắc', 'Đắc'],
  'Thiên Lương': ['Miếu', 'Vượng', 'Miếu', 'Miếu', 'Vượng', 'Hãm', 'Miếu', 'Vượng', 'Hãm', 'Đắc', 'Vượng', 'Hãm'],
  'Thất Sát': ['Vượng', 'Miếu', 'Miếu', 'Hãm', 'Đắc', 'Bình', 'Vượng', 'Miếu', 'Miếu', 'Hãm', 'Đắc', 'Bình'],
  'Phá Quân': ['Miếu', 'Vượng', 'Hãm', 'Hãm', 'Đắc', 'Hãm', 'Miếu', 'Vượng', 'Hãm', 'Hãm', 'Đắc', 'Hãm'],
};

const MUTAGEN_LABELS: [ZiWeiMutagen, ZiWeiMutagen, ZiWeiMutagen, ZiWeiMutagen] = [
  'Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ',
];

/**
 * Ngũ Hổ Độn khởi từ cung Dần (branch index 2):
 * - Giáp/Kỷ (0,5) -> khởi Bính (2) tại Dần
 * - Ất/Canh (1,6) -> khởi Mậu (4) tại Dần
 * - Bính/Tân (2,7) -> khởi Canh (6) tại Dần
 * - Đinh/Nhâm (3,8) -> khởi Nhâm (8) tại Dần
 * - Mậu/Quý (4,9) -> khởi Giáp (0) tại Dần
 * Quy tắc Tử Vi Đẩu Số: Can cung Tý (0) === Can cung Dần (2), Can cung Sửu (1) === Can cung Mão (3).
 */
export function computePalaceStemsNguHoDon(yearStemIndex: number): number[] {
  const normalizedYearStem = ((yearStemIndex % 10) + 10) % 10;
  const tigerStemStart = [2, 4, 6, 8, 0][normalizedYearStem % 5];
  const palaceStems: number[] = Array(12).fill(0);
  for (let b = 2; b < 12; b++) {
    palaceStems[b] = (tigerStemStart + (b - 2)) % 10;
  }
  palaceStems[0] = palaceStems[2];
  palaceStems[1] = palaceStems[3];
  return palaceStems;
}

export function getFourMutagens(stemIndex: number, school: ZiWeiSchool): [string, string, string, string] {
  const normalized = ((stemIndex % 10) + 10) % 10;
  const base: Record<number, [string, string, string, string]> = {
    0: ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],
    1: ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],
    2: ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'],
    3: ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],
    4: ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],
    5: ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],
    6: ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],
    7: ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],
    8: ['Thiên Lương', 'Tử Vi', 'Tả Phù', 'Vũ Khúc'],
    9: ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],
  };

  if (school === 'thien_luong') {
    if (normalized === 6) return ['Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Thái Âm'];
    if (normalized === 8) return ['Thiên Lương', 'Tử Vi', 'Thiên Phủ', 'Vũ Khúc'];
  }
  if (school === 'trung_chau') {
    if (normalized === 4) return ['Tham Lang', 'Thái Âm', 'Thái Dương', 'Thiên Cơ'];
    if (normalized === 8) return ['Thiên Lương', 'Tử Vi', 'Thiên Phủ', 'Vũ Khúc'];
  }
  if (school === 'bac_phai') {
    if (normalized === 6) return ['Thái Dương', 'Vũ Khúc', 'Thiên Phủ', 'Thiên Đồng'];
    if (normalized === 8) return ['Thiên Lương', 'Tử Vi', 'Tả Phù', 'Vũ Khúc'];
  }
  return base[normalized];
}

const NAP_AM_TABLE: Array<{ vi: string; en: string; element: FiveElement }> = [
  { vi: 'Hải Trung Kim', en: 'Sea Gold (Metal)', element: 'Kim' },
  { vi: 'Lư Trung Hỏa', en: 'Furnace Fire', element: 'Hỏa' },
  { vi: 'Đại Lâm Mộc', en: 'Great Forest Wood', element: 'Mộc' },
  { vi: 'Lộ Bàng Thổ', en: 'Roadside Earth', element: 'Thổ' },
  { vi: 'Kiếm Phong Kim', en: 'Sword-Tip Metal', element: 'Kim' },
  { vi: 'Sơn Đầu Hỏa', en: 'Mountain-Top Fire', element: 'Hỏa' },
  { vi: 'Giản Hạ Thủy', en: 'Brook Water', element: 'Thủy' },
  { vi: 'Thành Đầu Thổ', en: 'City-Wall Earth', element: 'Thổ' },
  { vi: 'Bạch Lạp Kim', en: 'White Wax Metal', element: 'Kim' },
  { vi: 'Dương Liễu Mộc', en: 'Willow Wood', element: 'Mộc' },
  { vi: 'Tuyền Trung Thủy', en: 'Spring Water', element: 'Thủy' },
  { vi: 'Ốc Thượng Thổ', en: 'Roof-Tile Earth', element: 'Thổ' },
  { vi: 'Tích Lịch Hỏa', en: 'Thunderbolt Fire', element: 'Hỏa' },
  { vi: 'Tùng Bách Mộc', en: 'Pine & Cypress Wood', element: 'Mộc' },
  { vi: 'Trường Lưu Thủy', en: 'Long River Water', element: 'Thủy' },
  { vi: 'Sa Trung Kim', en: 'Sand-Embedded Metal', element: 'Kim' },
  { vi: 'Sơn Hạ Hỏa', en: 'Foothill Fire', element: 'Hỏa' },
  { vi: 'Bình Địa Mộc', en: 'Plain Wood', element: 'Mộc' },
  { vi: 'Bích Thượng Thổ', en: 'Wall Earth', element: 'Thổ' },
  { vi: 'Kim Bạch Kim', en: 'Gold Foil Metal', element: 'Kim' },
  { vi: 'Phúc Đăng Hỏa', en: 'Lamp Fire', element: 'Hỏa' },
  { vi: 'Thiên Hà Thủy', en: 'Milky Way Water', element: 'Thủy' },
  { vi: 'Đại Trạch Thổ', en: 'Great Marsh Earth', element: 'Thổ' },
  { vi: 'Thoa Xuyến Kim', en: 'Hairpin Gold (Metal)', element: 'Kim' },
  { vi: 'Tang Đố Mộc', en: 'Mulberry Wood', element: 'Mộc' },
  { vi: 'Đại Khê Thủy', en: 'Great Stream Water', element: 'Thủy' },
  { vi: 'Sa Trung Thổ', en: 'Desert Sand Earth', element: 'Thổ' },
  { vi: 'Thiên Thượng Hỏa', en: 'Celestial Fire', element: 'Hỏa' },
  { vi: 'Thạch Lựu Mộc', en: 'Pomegranate Wood', element: 'Mộc' },
  { vi: 'Đại Hải Thủy', en: 'Great Ocean Water', element: 'Thủy' },
];

function getNapAm(stemIndex: number, branchIndex: number) {
  for (let i = 0; i < 60; i++) {
    if (i % 10 === stemIndex && i % 12 === branchIndex) {
      return NAP_AM_TABLE[Math.floor(i / 2)];
    }
  }
  return NAP_AM_TABLE[0];
}

function getCucFromElement(el: FiveElement): { num: 2 | 3 | 4 | 5 | 6; vi: string; en: string } {
  switch (el) {
    case 'Thủy': return { num: 2, vi: 'Thủy Nhị Cục', en: 'Water 2nd Bureau' };
    case 'Mộc': return { num: 3, vi: 'Mộc Tam Cục', en: 'Wood 3rd Bureau' };
    case 'Kim': return { num: 4, vi: 'Kim Tứ Cục', en: 'Metal 4th Bureau' };
    case 'Thổ': return { num: 5, vi: 'Thổ Ngũ Cục', en: 'Earth 5th Bureau' };
    case 'Hỏa': return { num: 6, vi: 'Hỏa Lục Cục', en: 'Fire 6th Bureau' };
  }
}

function mod12(n: number): number {
  return ((n % 12) + 12) % 12;
}

function computeZiWeiBranch(lunarDay: number, cuc: number): number {
  const remainder = lunarDay % cuc;
  const quotient = Math.floor(lunarDay / cuc);
  if (remainder === 0) {
    return mod12(2 + quotient - 1);
  }
  const x = cuc - remainder;
  const y = (lunarDay + x) / cuc;
  if (x % 2 === 1) {
    return mod12(2 + y - 1 - x);
  }
  return mod12(2 + y - 1 + x);
}

const MENH_CHU_BY_BRANCH = [
  'Tham Lang', 'Cự Môn', 'Lộc Tồn', 'Văn Khúc', 'Liêm Trinh', 'Vũ Khúc',
  'Phá Quân', 'Vũ Khúc', 'Liêm Trinh', 'Văn Khúc', 'Lộc Tồn', 'Cự Môn',
];

const THAN_CHU_BY_YEAR_BRANCH = [
  'Linh Tinh', 'Thiên Tướng', 'Thiên Lương', 'Thiên Đồng', 'Văn Xương', 'Thiên Cơ',
  'Hỏa Tinh', 'Thiên Tướng', 'Thiên Lương', 'Thiên Đồng', 'Văn Xương', 'Thiên Cơ',
];

export function calculateZiWeiChart(
  input: BirthInput,
  config: ZiWeiSchoolConfig,
  options?: ZiWeiChartOptions,
): ZiWeiChart {
  const [yStr, mStr, dStr] = input.birthDate.split('-');
  const year = Number(yStr) || 1996;
  const month = Number(mStr) || 8;
  const day = Number(dStr) || 18;

  const warnings: Array<{ vi: string; en: string }> = [];
  let hour = 12;
  let minute = 0;

  if (input.birthTimeKnown && input.birthTime) {
    const [hStr, minStr] = input.birthTime.split(':');
    hour = Number(hStr) || 0;
    minute = Number(minStr) || 0;
  } else {
    warnings.push({
      vi: 'Chưa rõ giờ sinh — hệ thống tạm lập lá số tham khảo theo giờ Ngọ (12:00). Hãy dùng Trình Dò Giờ Sinh để xác định cung Mệnh chính xác.',
      en: 'Birth time unknown — chart is temporarily cast for Noon (Ngọ hour). Use the Birth Hour Rectification Wizard for accurate palace placement.',
    });
  }

  const lunar = convertSolarToLunar(
    year,
    month,
    day,
    hour,
    minute,
    config.lunarTimezone,
    config.lateZiMode === 'next_day',
  );

  let effectiveLunarMonth = lunar.lunarMonth;
  if (lunar.isLeapMonth) {
    if (config.leapMonthMode === 'next_month') {
      effectiveLunarMonth = (lunar.lunarMonth % 12) + 1;
    } else if (config.leapMonthMode === 'split_15' && lunar.lunarDay > 15) {
      effectiveLunarMonth = (lunar.lunarMonth % 12) + 1;
    }
    warnings.push({
      vi: `Ngày sinh rơi vào tháng ${lunar.lunarMonth} nhuận Âm lịch — đang áp dụng quy tắc "${config.leapMonthMode}".`,
      en: `Birth falls in leap lunar month ${lunar.lunarMonth} — applying "${config.leapMonthMode}" rule.`,
    });
  }

  const lifeBranch = mod12(2 + (effectiveLunarMonth - 1) - lunar.hourBranchIndex);
  const bodyBranch = mod12(2 + (effectiveLunarMonth - 1) + lunar.hourBranchIndex);

  const palaceStems = computePalaceStemsNguHoDon(lunar.yearStemIndex);

  const menhNapAm = getNapAm(palaceStems[lifeBranch], lifeBranch);
  const birthYearNapAm = getNapAm(lunar.yearStemIndex, lunar.yearBranchIndex);
  const cuc = getCucFromElement(menhNapAm.element);

  const isYangYear = lunar.yearStemIndex % 2 === 0;
  const isMale = input.gender === 'male';
  const clockwiseMajorLimit = (isYangYear && isMale) || (!isYangYear && !isMale);

  const yinYangDirectionVi = isYangYear
    ? isMale
      ? 'Dương Nam · Thuận hành'
      : 'Dương Nữ · Nghịch hành'
    : isMale
      ? 'Âm Nam · Nghịch hành'
      : 'Âm Nữ · Thuận hành';
  const yinYangDirectionEn = isYangYear
    ? isMale
      ? 'Yang Male · Clockwise'
      : 'Yang Female · Counter-clockwise'
    : isMale
      ? 'Yin Male · Counter-clockwise'
      : 'Yin Female · Clockwise';

  const laiNhanBranch = palaceStems.findIndex(
    (s, b) => s === lunar.yearStemIndex && b !== 0 && b !== 1,
  );
  const resolvedLaiNhan = laiNhanBranch >= 0 ? laiNhanBranch : lifeBranch;

  const starsByBranch: Record<number, string[]> = {};
  for (let b = 0; b < 12; b++) starsByBranch[b] = [];
  const place = (branch: number, name: string) => {
    const b = mod12(branch);
    if (!starsByBranch[b].includes(name)) starsByBranch[b].push(name);
  };

  const ziWeiBranch = computeZiWeiBranch(lunar.lunarDay, cuc.num);
  place(ziWeiBranch, 'Tử Vi');
  place(ziWeiBranch - 1, 'Thiên Cơ');
  place(ziWeiBranch - 3, 'Thái Dương');
  place(ziWeiBranch - 4, 'Vũ Khúc');
  place(ziWeiBranch - 5, 'Thiên Đồng');
  place(ziWeiBranch - 8, 'Liêm Trinh');

  const tianFuBranch = mod12(4 - ziWeiBranch);
  place(tianFuBranch, 'Thiên Phủ');
  place(tianFuBranch + 1, 'Thái Âm');
  place(tianFuBranch + 2, 'Tham Lang');
  place(tianFuBranch + 3, 'Cự Môn');
  place(tianFuBranch + 4, 'Thiên Tướng');
  place(tianFuBranch + 5, 'Thiên Lương');
  place(tianFuBranch + 6, 'Thất Sát');
  place(tianFuBranch + 10, 'Phá Quân');

  place(4 + (effectiveLunarMonth - 1), 'Tả Phù');
  place(10 - (effectiveLunarMonth - 1), 'Hữu Bật');
  place(10 - lunar.hourBranchIndex, 'Văn Xương');
  place(4 + lunar.hourBranchIndex, 'Văn Khúc');

  const KHOI_BRANCH = [1, 0, 11, 11, 1, 0, 1, 6, 3, 3];
  const VIET_BRANCH = [7, 8, 9, 9, 7, 8, 7, 2, 5, 5];
  place(KHOI_BRANCH[lunar.yearStemIndex], 'Thiên Khôi');
  place(VIET_BRANCH[lunar.yearStemIndex], 'Thiên Việt');

  const LOC_TON_BRANCH = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
  const locTonBranch = LOC_TON_BRANCH[lunar.yearStemIndex];
  place(locTonBranch, 'Lộc Tồn');
  place(locTonBranch + 1, 'Kình Dương');
  place(locTonBranch - 1, 'Đà La');

  const THIEN_MA_MAP: Record<number, number> = {
    2: 8, 6: 8, 10: 8, 8: 2, 0: 2, 4: 2, 5: 11, 9: 11, 1: 11, 11: 5, 3: 5, 7: 5,
  };
  place(THIEN_MA_MAP[lunar.yearBranchIndex], 'Thiên Mã');
  place(11 - lunar.hourBranchIndex, 'Địa Không');
  place(11 + lunar.hourBranchIndex, 'Địa Kiếp');

  const hoaStart = [2, 6, 10].includes(lunar.yearBranchIndex)
    ? 1
    : [8, 0, 4].includes(lunar.yearBranchIndex)
      ? 2
      : [5, 9, 1].includes(lunar.yearBranchIndex)
        ? 3
        : 9;
  const linhStart = [2, 6, 10].includes(lunar.yearBranchIndex) ? 3 : 10;
  place(hoaStart + lunar.hourBranchIndex, 'Hỏa Tinh');
  place(linhStart + lunar.hourBranchIndex, 'Linh Tinh');

  const hongLoanBranch = mod12(3 - lunar.yearBranchIndex);
  place(hongLoanBranch, 'Hồng Loan');
  place(hongLoanBranch + 6, 'Thiên Hỷ');

  const DAO_HOA_MAP: Record<number, number> = {
    2: 3, 6: 3, 10: 3, 8: 9, 0: 9, 4: 9, 5: 6, 9: 6, 1: 6, 11: 0, 3: 0, 7: 0,
  };
  place(DAO_HOA_MAP[lunar.yearBranchIndex], 'Đào Hoa');

  const tuanBase = mod12(lunar.yearBranchIndex - lunar.yearStemIndex);
  const tuanBranches = [mod12(tuanBase - 2), mod12(tuanBase - 1)];
  const TRIET_BY_STEM: Array<[number, number]> = [
    [8, 9], [6, 7], [4, 5], [2, 3], [0, 1],
    [8, 9], [6, 7], [4, 5], [2, 3], [0, 1],
  ];
  const trietBranches = TRIET_BY_STEM[lunar.yearStemIndex];

  const activeAnnualYear = options?.activeAnnualYear ?? new Date().getFullYear();
  const annualPalaceBranchIndex = mod12(activeAnnualYear + 8);
  const annualStemIndex = ((activeAnnualYear - 4) % 10 + 10) % 10;

  const nominalAge = Math.max(1, activeAnnualYear - lunar.lunarYear + 1);
  let defaultMajorLimitBranch = lifeBranch;
  for (let b = 0; b < 12; b++) {
    const stepFromLife = clockwiseMajorLimit ? mod12(b - lifeBranch) : mod12(lifeBranch - b);
    const start = cuc.num + stepFromLife * 10;
    const end = start + 9;
    if (nominalAge >= start && nominalAge <= end) {
      defaultMajorLimitBranch = b;
      break;
    }
  }
  const activeMajorLimitBranch =
    options?.activeMajorLimitBranch !== undefined
      ? mod12(options.activeMajorLimitBranch)
      : defaultMajorLimitBranch;

  const birthMutagensList = getFourMutagens(lunar.yearStemIndex, config.school);
  const majorLimitMutagensList = getFourMutagens(palaceStems[activeMajorLimitBranch], config.school);
  const annualMutagensList = getFourMutagens(annualStemIndex, config.school);

  const starToBranch = new Map<string, number>();
  for (let b = 0; b < 12; b++) {
    for (const s of starsByBranch[b]) {
      starToBranch.set(s, b);
    }
  }

  const palaceNameIdxByBranch = (b: number) => mod12(lifeBranch - b);

  const palaces: ZiWeiPalace[] = [];
  for (let b = 0; b < 12; b++) {
    const pIdx = palaceNameIdxByBranch(b);
    const stepFromLife = clockwiseMajorLimit ? mod12(b - lifeBranch) : mod12(lifeBranch - b);
    const majorLimitStart = cuc.num + stepFromLife * 10;
    const majorLimitEnd = majorLimitStart + 9;

    const starEntries: ZiWeiStar[] = starsByBranch[b].map((starName) => {
      const meta = STAR_META[starName] ?? {
        nameEn: starName,
        element: 'Thổ' as FiveElement,
        category: 'auxiliary' as const,
      };
      const birthIdx = birthMutagensList.indexOf(starName);
      const majorIdx = majorLimitMutagensList.indexOf(starName);
      const annualIdx = annualMutagensList.indexOf(starName);
      return {
        nameVi: starName,
        nameEn: meta.nameEn,
        category: meta.category,
        element: meta.element,
        brightness: BRIGHTNESS_MAP[starName]?.[b],
        mutagen: birthIdx >= 0 ? MUTAGEN_LABELS[birthIdx] : undefined,
        majorMutagen: majorIdx >= 0 ? MUTAGEN_LABELS[majorIdx] : undefined,
        annualMutagen: annualIdx >= 0 ? MUTAGEN_LABELS[annualIdx] : undefined,
      };
    });

    const pMutagens = getFourMutagens(palaceStems[b], config.school);
    const flyingMutagens = pMutagens.map((starName, idx) => {
      const targetBranch = starToBranch.get(starName) ?? b;
      const targetPIdx = palaceNameIdxByBranch(targetBranch);
      return {
        mutagen: MUTAGEN_LABELS[idx],
        starName,
        targetBranchIndex: targetBranch,
        targetPalaceName: PALACE_NAMES_VI[targetPIdx],
        isSelfMutagen: targetBranch === b,
      };
    });

    const selfMutagenEntry = flyingMutagens.find((f) => f.isSelfMutagen);

    palaces.push({
      branchIndex: b,
      branchName: EARTHLY_BRANCHES[b],
      stemIndex: palaceStems[b],
      stemName: HEAVENLY_STEMS[palaceStems[b]],
      palaceNameVi: PALACE_NAMES_VI[pIdx],
      palaceNameEn: PALACE_NAMES_EN[pIdx],
      isLifePalace: b === lifeBranch,
      isBodyPalace: b === bodyBranch,
      isLaiNhanPalace: b === resolvedLaiNhan,
      hasTuan: tuanBranches.includes(b),
      hasTriet: trietBranches.includes(b),
      majorLimitStart,
      majorLimitEnd,
      stars: starEntries,
      selfMutagenType: selfMutagenEntry?.mutagen,
      flyingMutagens,
      sanFangSiZheng: [b, mod12(b + 6), mod12(b + 4), mod12(b + 8)],
      gridRow: BRANCH_GRID_POS[b].row,
      gridCol: BRANCH_GRID_POS[b].col,
    });
  }

  const mapMutagenEntries = (list: [string, string, string, string]): ZiWeiMutagenEntry[] =>
    list.map((starName, idx) => {
      const b = starToBranch.get(starName) ?? lifeBranch;
      const pIdx = palaceNameIdxByBranch(b);
      return {
        mutagen: MUTAGEN_LABELS[idx],
        starName,
        branchIndex: b,
        palaceNameVi: PALACE_NAMES_VI[pIdx],
        palaceNameEn: PALACE_NAMES_EN[pIdx],
      };
    });

  const birthYearMutagens = mapMutagenEntries(birthMutagensList);
  const majorLimitMutagens = mapMutagenEntries(majorLimitMutagensList);
  const annualMutagens = mapMutagenEntries(annualMutagensList);
  const patterns = detectZiWeiPatterns(palaces, lifeBranch);

  return {
    input,
    config,
    lunarDate: {
      year: lunar.lunarYear,
      month: lunar.lunarMonth,
      day: lunar.lunarDay,
      isLeapMonth: lunar.isLeapMonth,
      yearStem: lunar.yearStem,
      yearBranch: lunar.yearBranch,
      monthStem: lunar.monthStem,
      monthBranch: lunar.monthBranch,
      dayStem: lunar.dayStem,
      dayBranch: lunar.dayBranch,
      hourBranch: lunar.hourBranch,
      timezoneUsed: lunar.timezoneUsed,
    },
    cucNameVi: cuc.vi,
    cucNameEn: cuc.en,
    cucNumber: cuc.num,
    napAmVi: birthYearNapAm.vi,
    napAmEn: birthYearNapAm.en,
    menhChu: MENH_CHU_BY_BRANCH[lifeBranch],
    thanChu: THAN_CHU_BY_YEAR_BRANCH[lunar.yearBranchIndex],
    yinYangDirectionVi,
    yinYangDirectionEn,
    birthYearMutagens,
    majorLimitMutagens,
    annualMutagens,
    activeMajorLimitBranch,
    activeAnnualYear,
    patterns,
    palaces,
    annualPalaceBranchIndex,
    warnings,
  };
}
