import * as Astronomy from 'astronomy-engine';

export const HEAVENLY_STEMS = [
  'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý',
] as const;

export const EARTHLY_BRANCHES = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
] as const;

export interface LunarConversionResult {
  lunarYear: number;
  lunarMonth: number;
  lunarDay: number;
  isLeapMonth: boolean;
  yearStemIndex: number;
  yearBranchIndex: number;
  monthStemIndex: number;
  monthBranchIndex: number;
  dayStemIndex: number;
  dayBranchIndex: number;
  hourBranchIndex: number;
  yearStem: string;
  yearBranch: string;
  monthStem: string;
  monthBranch: string;
  dayStem: string;
  dayBranch: string;
  hourBranch: string;
  timezoneUsed: number;
}

function julianDayNumber(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

function utcDateToLocalJdn(date: Date, tzOffsetHours: number): number {
  const shifted = new Date(date.getTime() + tzOffsetHours * 3600_000);
  return julianDayNumber(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth() + 1,
    shifted.getUTCDate(),
  );
}

function getSunLongitudeSectorAtLocalMidnight(jdn: number, tzOffsetHours: number): number {
  const unixMs = (jdn - 2440587.5) * 86400_000 - tzOffsetHours * 3600_000;
  const time = Astronomy.MakeTime(new Date(unixMs));
  const lon = ((Astronomy.SunPosition(time).elon % 360) + 360) % 360;
  return Math.floor(lon / 30);
}

const newMoonCache = new Map<string, number[]>();

function findNewMoonsAroundYear(year: number, tzOffsetHours: number): number[] {
  const key = `${year}:${tzOffsetHours}`;
  const cached = newMoonCache.get(key);
  if (cached) return cached;

  const jdns: number[] = [];
  let cursor = new Date(Date.UTC(year - 1, 10, 1));
  const end = new Date(Date.UTC(year + 1, 1, 15));

  while (cursor < end) {
    const nm = Astronomy.SearchMoonPhase(0, cursor, 35);
    if (!nm) break;
    const jdn = utcDateToLocalJdn(nm.date, tzOffsetHours);
    if (jdns.length === 0 || jdns[jdns.length - 1] !== jdn) {
      jdns.push(jdn);
    }
    cursor = new Date(nm.date.getTime() + 26 * 86400_000);
  }

  newMoonCache.set(key, jdns);
  return jdns;
}

function getMonth11StartJdn(year: number, tzOffsetHours: number): number {
  const seasons = Astronomy.Seasons(year);
  const solsticeJdn = utcDateToLocalJdn(seasons.dec_solstice.date, tzOffsetHours);
  const newMoons = findNewMoonsAroundYear(year, tzOffsetHours);

  let month11Jdn = newMoons[0];
  for (const jdn of newMoons) {
    if (jdn <= solsticeJdn) {
      month11Jdn = jdn;
    } else {
      break;
    }
  }
  return month11Jdn;
}

export function convertSolarToLunar(
  year: number,
  month: number,
  day: number,
  hour: number,
  _minute: number,
  tzOffsetHours: 7 | 8 = 7,
  lateZiNextDay = true,
): LunarConversionResult {
  let calcYear = year;
  let calcMonth = month;
  let calcDay = day;
  if (lateZiNextDay && hour >= 23) {
    const nextDate = new Date(Date.UTC(year, month - 1, day + 1));
    calcYear = nextDate.getUTCFullYear();
    calcMonth = nextDate.getUTCMonth() + 1;
    calcDay = nextDate.getUTCDate();
  }

  const targetJdn = julianDayNumber(calcYear, calcMonth, calcDay);

  let a11 = getMonth11StartJdn(calcYear - 1, tzOffsetHours);
  let b11 = getMonth11StartJdn(calcYear, tzOffsetHours);
  if (targetJdn >= b11) {
    a11 = b11;
    b11 = getMonth11StartJdn(calcYear + 1, tzOffsetHours);
  }

  const candidatePool = [
    ...findNewMoonsAroundYear(calcYear - 1, tzOffsetHours),
    ...findNewMoonsAroundYear(calcYear, tzOffsetHours),
    ...findNewMoonsAroundYear(calcYear + 1, tzOffsetHours),
  ];
  const uniqueMonths = Array.from(new Set(candidatePool))
    .filter((j) => j >= a11 && j <= b11)
    .sort((a, b) => a - b);

  const monthCount = uniqueMonths.length - 1;
  let leapIdx = -1;
  if (monthCount === 13) {
    for (let i = 1; i < uniqueMonths.length - 1; i++) {
      const sStart = getSunLongitudeSectorAtLocalMidnight(uniqueMonths[i], tzOffsetHours);
      const sNext = getSunLongitudeSectorAtLocalMidnight(uniqueMonths[i + 1], tzOffsetHours);
      if (sStart === sNext) {
        leapIdx = i;
        break;
      }
    }
  }

  let currentIdx = 0;
  for (let i = 0; i < uniqueMonths.length - 1; i++) {
    if (targetJdn >= uniqueMonths[i] && targetJdn < uniqueMonths[i + 1]) {
      currentIdx = i;
      break;
    }
  }

  const lunarDay = targetJdn - uniqueMonths[currentIdx] + 1;
  const isLeapMonth = leapIdx !== -1 && currentIdx === leapIdx;

  let monthOffset = currentIdx;
  if (leapIdx !== -1 && currentIdx >= leapIdx) {
    monthOffset -= 1;
  }

  let lunarMonth = monthOffset + 11;
  if (lunarMonth > 12) lunarMonth -= 12;

  let lunarYear = calcYear;
  if (lunarMonth >= 11 && calcMonth <= 2) {
    lunarYear = calcYear - 1;
  } else if (lunarMonth <= 2 && calcMonth >= 11) {
    lunarYear = calcYear + 1;
  }

  const yearStemIndex = ((lunarYear + 6) % 10 + 10) % 10;
  const yearBranchIndex = ((lunarYear + 8) % 12 + 12) % 12;
  const monthStemIndex = ((yearStemIndex * 2 + lunarMonth + 1) % 10 + 10) % 10;
  const monthBranchIndex = (lunarMonth + 1) % 12;

  const dayStemIndex = ((targetJdn + 9) % 10 + 10) % 10;
  const dayBranchIndex = ((targetJdn + 1) % 12 + 12) % 12;
  const hourBranchIndex = Math.floor(((hour + 1) % 24) / 2);

  return {
    lunarYear,
    lunarMonth,
    lunarDay,
    isLeapMonth,
    yearStemIndex,
    yearBranchIndex,
    monthStemIndex,
    monthBranchIndex,
    dayStemIndex,
    dayBranchIndex,
    hourBranchIndex,
    yearStem: HEAVENLY_STEMS[yearStemIndex],
    yearBranch: EARTHLY_BRANCHES[yearBranchIndex],
    monthStem: HEAVENLY_STEMS[monthStemIndex],
    monthBranch: EARTHLY_BRANCHES[monthBranchIndex],
    dayStem: HEAVENLY_STEMS[dayStemIndex],
    dayBranch: EARTHLY_BRANCHES[dayBranchIndex],
    hourBranch: EARTHLY_BRANCHES[hourBranchIndex],
    timezoneUsed: tzOffsetHours,
  };
}
