export type Language = 'vi' | 'en';
export type ReadingMode = 'psychology' | 'academic';
export type Gender = 'male' | 'female';
export type SystemKey = 'tu_vi' | 'bat_tu' | 'western' | 'zodiac' | 'tarot' | 'cross_system';

export interface BirthInput {
  name: string;
  birthDate: string; // YYYY-MM-DD
  birthTime: string | null; // HH:mm
  birthTimeKnown: boolean;
  birthPlace: string;
  latitude: number;
  longitude: number;
  timezoneOffset: number;
  gender: Gender;
}

export interface CityPreset {
  id: string;
  nameVi: string;
  nameEn: string;
  country: string;
  latitude: number;
  longitude: number;
  timezoneOffset: number;
}

export const CITY_PRESETS: CityPreset[] = [
  { id: 'hanoi', nameVi: 'Hà Nội', nameEn: 'Hanoi', country: 'VN', latitude: 21.0285, longitude: 105.8542, timezoneOffset: 7 },
  { id: 'hcmc', nameVi: 'TP. Hồ Chí Minh', nameEn: 'Ho Chi Minh City', country: 'VN', latitude: 10.8231, longitude: 106.6297, timezoneOffset: 7 },
  { id: 'danang', nameVi: 'Đà Nẵng', nameEn: 'Da Nang', country: 'VN', latitude: 16.0544, longitude: 108.2022, timezoneOffset: 7 },
  { id: 'hue', nameVi: 'Huế', nameEn: 'Hue', country: 'VN', latitude: 16.4637, longitude: 107.5909, timezoneOffset: 7 },
  { id: 'haiphong', nameVi: 'Hải Phòng', nameEn: 'Hai Phong', country: 'VN', latitude: 20.8449, longitude: 106.6881, timezoneOffset: 7 },
  { id: 'cantho', nameVi: 'Cần Thơ', nameEn: 'Can Tho', country: 'VN', latitude: 10.0452, longitude: 105.7469, timezoneOffset: 7 },
  { id: 'dalat', nameVi: 'Đà Lạt', nameEn: 'Da Lat', country: 'VN', latitude: 11.9404, longitude: 108.4583, timezoneOffset: 7 },
  { id: 'nhatrang', nameVi: 'Nha Trang', nameEn: 'Nha Trang', country: 'VN', latitude: 12.2388, longitude: 109.1967, timezoneOffset: 7 },
  { id: 'singapore', nameVi: 'Singapore', nameEn: 'Singapore', country: 'SG', latitude: 1.3521, longitude: 103.8198, timezoneOffset: 8 },
  { id: 'taipei', nameVi: 'Đài Bắc', nameEn: 'Taipei', country: 'TW', latitude: 25.033, longitude: 121.5654, timezoneOffset: 8 },
  { id: 'tokyo', nameVi: 'Tokyo', nameEn: 'Tokyo', country: 'JP', latitude: 35.6762, longitude: 139.6503, timezoneOffset: 9 },
  { id: 'london', nameVi: 'London', nameEn: 'London', country: 'UK', latitude: 51.5072, longitude: -0.1276, timezoneOffset: 0 },
  { id: 'paris', nameVi: 'Paris', nameEn: 'Paris', country: 'FR', latitude: 48.8566, longitude: 2.3522, timezoneOffset: 1 },
  { id: 'newyork', nameVi: 'New York', nameEn: 'New York', country: 'US', latitude: 40.7128, longitude: -74.006, timezoneOffset: -5 },
  { id: 'sanfrancisco', nameVi: 'San Francisco', nameEn: 'San Francisco', country: 'US', latitude: 37.7749, longitude: -122.4194, timezoneOffset: -8 },
  { id: 'sydney', nameVi: 'Sydney', nameEn: 'Sydney', country: 'AU', latitude: -33.8688, longitude: 151.2093, timezoneOffset: 10 },
  { id: 'tromso', nameVi: 'Tromsø (Vĩ độ cực >66.56°)', nameEn: 'Tromsø (Arctic >66.56°)', country: 'NO', latitude: 69.6492, longitude: 18.9553, timezoneOffset: 1 },
];

export const DEFAULT_BIRTH_INPUT: BirthInput = {
  name: 'Minh Anh',
  birthDate: '1996-08-18',
  birthTime: '09:30',
  birthTimeKnown: true,
  birthPlace: 'Hà Nội',
  latitude: 21.0285,
  longitude: 105.8542,
  timezoneOffset: 7,
  gender: 'female',
};

export type ZiWeiSchool = 'nam_phai' | 'thien_luong' | 'trung_chau' | 'bac_phai';
export type LeapMonthMode = 'same_month' | 'split_15' | 'next_month';
export type LateZiMode = 'next_day' | 'same_day';
export type ZiWeiMutagen = 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ';

export interface ZiWeiSchoolConfig {
  school: ZiWeiSchool;
  leapMonthMode: LeapMonthMode;
  lateZiMode: LateZiMode;
  lunarTimezone: 7 | 8;
}

export interface ZiWeiChartOptions {
  activeMajorLimitBranch?: number;
  activeAnnualYear?: number;
}

export type FiveElement = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';

export interface ZiWeiStar {
  nameVi: string;
  nameEn: string;
  category: 'major' | 'auspicious' | 'malefic' | 'auxiliary';
  element: FiveElement;
  brightness?: 'Miếu' | 'Vượng' | 'Đắc' | 'Bình' | 'Hãm';
  mutagen?: ZiWeiMutagen;
  majorMutagen?: ZiWeiMutagen;
  annualMutagen?: ZiWeiMutagen;
}

export interface ZiWeiFlyingMutagen {
  mutagen: ZiWeiMutagen;
  starName: string;
  targetBranchIndex: number;
  targetPalaceName: string;
  isSelfMutagen: boolean;
}

export interface ZiWeiMutagenEntry {
  mutagen: ZiWeiMutagen;
  starName: string;
  branchIndex: number;
  palaceNameVi: string;
  palaceNameEn: string;
}

export interface ZiWeiPattern {
  id: string;
  nameVi: string;
  nameEn: string;
  category: 'auspicious' | 'transformative' | 'cautionary';
  badgeVi: string;
  badgeEn: string;
  summaryVi: string;
  summaryEn: string;
  involvedBranches: number[];
}

export interface ZiWeiPalace {
  branchIndex: number;
  branchName: string;
  stemIndex: number;
  stemName: string;
  palaceNameVi: string;
  palaceNameEn: string;
  isLifePalace: boolean;
  isBodyPalace: boolean;
  isLaiNhanPalace: boolean;
  hasTuan: boolean;
  hasTriet: boolean;
  majorLimitStart: number;
  majorLimitEnd: number;
  stars: ZiWeiStar[];
  selfMutagenType?: ZiWeiMutagen;
  flyingMutagens: ZiWeiFlyingMutagen[];
  sanFangSiZheng: number[];
  gridRow: number;
  gridCol: number;
}

export interface ZiWeiChart {
  input: BirthInput;
  config: ZiWeiSchoolConfig;
  lunarDate: {
    year: number;
    month: number;
    day: number;
    isLeapMonth: boolean;
    yearStem: string;
    yearBranch: string;
    monthStem: string;
    monthBranch: string;
    dayStem: string;
    dayBranch: string;
    hourBranch: string;
    timezoneUsed: number;
  };
  cucNameVi: string;
  cucNameEn: string;
  cucNumber: 2 | 3 | 4 | 5 | 6;
  napAmVi: string;
  napAmEn: string;
  menhChu: string;
  thanChu: string;
  yinYangDirectionVi: string;
  yinYangDirectionEn: string;
  birthYearMutagens: ZiWeiMutagenEntry[];
  majorLimitMutagens: ZiWeiMutagenEntry[];
  annualMutagens: ZiWeiMutagenEntry[];
  activeMajorLimitBranch: number;
  activeAnnualYear: number;
  patterns: ZiWeiPattern[];
  palaces: ZiWeiPalace[];
  annualPalaceBranchIndex: number;
  warnings: Array<{ vi: string; en: string }>;
}

export interface BaZiPillar {
  labelVi: string;
  labelEn: string;
  stem: string;
  stemElement: FiveElement;
  stemPolarity: 'Dương' | 'Âm';
  branch: string;
  branchElement: FiveElement;
  tenGodVi: string;
  tenGodEn: string;
  hiddenStems: Array<{
    stem: string;
    element: FiveElement;
    tenGodVi: string;
    tenGodEn: string;
    role: 'Bản khí' | 'Trung khí' | 'Dư khí';
    weight: number;
  }>;
  napAmVi: string;
}

export interface BaZiChart {
  input: BirthInput;
  lateZiMode: LateZiMode;
  trueSolarTime: {
    civilTimeStr: string;
    trueSolarTimeStr: string;
    longitudeOffsetMin: number;
    equationOfTimeMin: number;
    totalDeltaMin: number;
  };
  solarTermInfo: {
    currentTermVi: string;
    currentTermEn: string;
    nextTermVi: string;
    daysToBoundary: number;
  };
  pillars: {
    year: BaZiPillar;
    month: BaZiPillar;
    day: BaZiPillar;
    hour: BaZiPillar | null;
  };
  dayMaster: {
    stem: string;
    element: FiveElement;
    polarity: 'Dương' | 'Âm';
    strengthScore: number;
    strengthLevelVi: 'Rất Nhược' | 'Nhược' | 'Trung Hòa' | 'Vượng' | 'Rất Vượng';
    strengthLevelEn: 'Very Weak' | 'Weak' | 'Balanced' | 'Strong' | 'Very Strong';
    dacLenh: boolean;
    dacDia: boolean;
    dacThe: boolean;
  };
  elementsBreakdown: Array<{
    element: FiveElement;
    elementEn: string;
    score: number;
    percentage: number;
  }>;
  usefulGod: {
    methodVi: string;
    methodEn: string;
    dungThan: FiveElement[];
    hyThan: FiveElement[];
    kyThan: FiveElement[];
    rationaleVi: string;
    rationaleEn: string;
  };
  luckPillars: Array<{
    index: number;
    startAge: number;
    endAge: number;
    startYear: number;
    stem: string;
    branch: string;
    element: FiveElement;
    tenGodVi: string;
  }>;
  currentAnnualPillar: {
    year: number;
    stem: string;
    branch: string;
    tenGodVi: string;
  };
  warnings: Array<{ vi: string; en: string }>;
}

export type HouseSystem = 'placidus' | 'whole_sign';
export type WesternQuality = 'Cardinal' | 'Fixed' | 'Mutable';

export interface WesternElementQualityStat {
  key: string;
  labelVi: string;
  labelEn: string;
  score: number;
  percentage: number;
}

export interface WesternLunarPhase {
  angleDeg: number;
  nameVi: string;
  nameEn: string;
  illuminationPct: number;
}

export interface WesternHouseCuspDetail {
  house: number;
  longitude: number;
  signIndex: number;
  signCode: string;
  signVi: string;
  signEn: string;
  degreeInSign: number;
  formattedDegree: string;
}

export interface WesternPlanet {
  id: string;
  nameVi: string;
  nameEn: string;
  symbol: string;
  longitude: number;
  signIndex: number;
  signVi: string;
  signEn: string;
  signSymbol: string;
  degreeInSign: number;
  formattedDegree: string;
  retrograde: boolean;
  housePlacidus: number | null;
  houseWholeSign: number | null;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  quality: WesternQuality;
}

export interface WesternAspect {
  planetA: string;
  planetB: string;
  planetAVi: string;
  planetBVi: string;
  type: 'conjunction' | 'sextile' | 'square' | 'trine' | 'opposition' | 'semisextile' | 'quincunx';
  nameVi: string;
  nameEn: string;
  symbol: string;
  angle: number;
  orb: number;
  nature: 'harmonious' | 'challenging' | 'neutral';
}

export interface WesternChart {
  input: BirthInput;
  houseSystem: HouseSystem;
  effectiveHouseSystem: HouseSystem;
  ascendant: number | null;
  midheaven: number | null;
  ascendantSignVi: string | null;
  ascendantSignEn: string | null;
  midheavenSignVi: string | null;
  midheavenSignEn: string | null;
  housesPlacidus: number[];
  housesWholeSign: number[];
  houseCuspsDetailed: WesternHouseCuspDetail[];
  planets: WesternPlanet[];
  aspects: WesternAspect[];
  elementsDistribution: WesternElementQualityStat[];
  qualitiesDistribution: WesternElementQualityStat[];
  lunarPhase: WesternLunarPhase;
  transits: Array<{
    id: string;
    nameVi: string;
    nameEn: string;
    symbol: string;
    longitude: number;
    signVi: string;
    signEn: string;
    formattedDegree: string;
  }>;
  warnings: Array<{ vi: string; en: string }>;
}

export type TarotSuit = 'major' | 'wands' | 'cups' | 'swords' | 'pentacles';
export type TarotSpreadType = 'one_card' | 'three_card' | 'love' | 'career' | 'celtic_cross';

export interface TarotCardData {
  id: string;
  slug: string;
  imagePath: string;
  number: number;
  arcana: 'Major' | 'Minor';
  suit: TarotSuit;
  nameEn: string;
  nameVi: string;
  elementVi: string;
  elementEn: string;
  astrologyCorrespEn: string;
  astrologyCorrespVi: string;
  astrologySignEn?: string;
  astrologyPlanetEn?: string;
  yesNo: 'Yes' | 'No' | 'Maybe';
  keywordsUprightVi: string[];
  keywordsUprightEn: string[];
  keywordsReversedVi: string[];
  keywordsReversedEn: string[];
  meaningUprightVi: string;
  meaningUprightEn: string;
  meaningReversedVi: string;
  meaningReversedEn: string;
  loveVi: string;
  loveEn: string;
  careerVi: string;
  careerEn: string;
  spiritVi: string;
  spiritEn: string;
}

export interface DrawnTarotCard {
  positionIndex: number;
  positionNameVi: string;
  positionNameEn: string;
  positionDescVi: string;
  positionDescEn: string;
  card: TarotCardData;
  isReversed: boolean;
  isFlipped: boolean;
}
