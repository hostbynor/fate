import * as Astronomy from 'astronomy-engine';
import type {
  BirthInput,
  HouseSystem,
  WesternAspect,
  WesternChart,
  WesternElementQualityStat,
  WesternHouseCuspDetail,
  WesternLunarPhase,
  WesternPlanet,
  WesternQuality,
} from './types.ts';

export const ZODIAC_SIGNS: Array<{
  index: number;
  id: string;
  vi: string;
  en: string;
  symbol: string;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  quality: WesternQuality;
}> = [
  { index: 0, id: 'aries', vi: 'Bạch Dương', en: 'Aries', symbol: 'ARI', element: 'Fire', quality: 'Cardinal' },
  { index: 1, id: 'taurus', vi: 'Kim Ngưu', en: 'Taurus', symbol: 'TAU', element: 'Earth', quality: 'Fixed' },
  { index: 2, id: 'gemini', vi: 'Song Tử', en: 'Gemini', symbol: 'GEM', element: 'Air', quality: 'Mutable' },
  { index: 3, id: 'cancer', vi: 'Cự Giải', en: 'Cancer', symbol: 'CAN', element: 'Water', quality: 'Cardinal' },
  { index: 4, id: 'leo', vi: 'Sư Tử', en: 'Leo', symbol: 'LEO', element: 'Fire', quality: 'Fixed' },
  { index: 5, id: 'virgo', vi: 'Xử Nữ', en: 'Virgo', symbol: 'VIR', element: 'Earth', quality: 'Mutable' },
  { index: 6, id: 'libra', vi: 'Thiên Bình', en: 'Libra', symbol: 'LIB', element: 'Air', quality: 'Cardinal' },
  { index: 7, id: 'scorpio', vi: 'Bọ Cạp', en: 'Scorpio', symbol: 'SCO', element: 'Water', quality: 'Fixed' },
  { index: 8, id: 'sagittarius', vi: 'Nhân Mã', en: 'Sagittarius', symbol: 'SAG', element: 'Fire', quality: 'Mutable' },
  { index: 9, id: 'capricorn', vi: 'Ma Kết', en: 'Capricorn', symbol: 'CAP', element: 'Earth', quality: 'Cardinal' },
  { index: 10, id: 'aquarius', vi: 'Bảo Bình', en: 'Aquarius', symbol: 'AQU', element: 'Air', quality: 'Fixed' },
  { index: 11, id: 'pisces', vi: 'Song Ngư', en: 'Pisces', symbol: 'PIS', element: 'Water', quality: 'Mutable' },
];

const PLANET_DEFS: Array<{
  id: string;
  body: Astronomy.Body;
  nameVi: string;
  nameEn: string;
  symbol: string;
}> = [
  { id: 'sun', body: Astronomy.Body.Sun, nameVi: 'Mặt Trời', nameEn: 'Sun', symbol: 'SUN' },
  { id: 'moon', body: Astronomy.Body.Moon, nameVi: 'Mặt Trăng', nameEn: 'Moon', symbol: 'MOO' },
  { id: 'mercury', body: Astronomy.Body.Mercury, nameVi: 'Sao Thủy', nameEn: 'Mercury', symbol: 'MER' },
  { id: 'venus', body: Astronomy.Body.Venus, nameVi: 'Sao Kim', nameEn: 'Venus', symbol: 'VEN' },
  { id: 'mars', body: Astronomy.Body.Mars, nameVi: 'Sao Hỏa', nameEn: 'Mars', symbol: 'MAR' },
  { id: 'jupiter', body: Astronomy.Body.Jupiter, nameVi: 'Sao Mộc', nameEn: 'Jupiter', symbol: 'JUP' },
  { id: 'saturn', body: Astronomy.Body.Saturn, nameVi: 'Sao Thổ', nameEn: 'Saturn', symbol: 'SAT' },
  { id: 'uranus', body: Astronomy.Body.Uranus, nameVi: 'Sao Thiên Vương', nameEn: 'Uranus', symbol: 'URA' },
  { id: 'neptune', body: Astronomy.Body.Neptune, nameVi: 'Sao Hải Vương', nameEn: 'Neptune', symbol: 'NEP' },
  { id: 'pluto', body: Astronomy.Body.Pluto, nameVi: 'Sao Diêm Vương', nameEn: 'Pluto', symbol: 'PLU' },
];

const ASPECT_DEFS: Array<{
  type: WesternAspect['type'];
  angle: number;
  orb: number;
  nameVi: string;
  nameEn: string;
  symbol: string;
  nature: WesternAspect['nature'];
}> = [
  { type: 'conjunction', angle: 0, orb: 8, nameVi: 'Trùng tụ (Conjunction)', nameEn: 'Conjunction', symbol: 'CONJ', nature: 'neutral' },
  { type: 'opposition', angle: 180, orb: 8, nameVi: 'Đối đỉnh (Opposition)', nameEn: 'Opposition', symbol: 'OPP', nature: 'challenging' },
  { type: 'trine', angle: 120, orb: 7, nameVi: 'Tam hợp (Trine)', nameEn: 'Trine', symbol: 'TRI', nature: 'harmonious' },
  { type: 'square', angle: 90, orb: 7, nameVi: 'Vuông góc (Square)', nameEn: 'Square', symbol: 'SQR', nature: 'challenging' },
  { type: 'sextile', angle: 60, orb: 5, nameVi: 'Lục hợp (Sextile)', nameEn: 'Sextile', symbol: 'SEX', nature: 'harmonious' },
  { type: 'quincunx', angle: 150, orb: 2.5, nameVi: 'Ngũ cung (Quincunx)', nameEn: 'Quincunx', symbol: 'QCX', nature: 'challenging' },
  { type: 'semisextile', angle: 30, orb: 2, nameVi: 'Bán lục hợp', nameEn: 'Semi-sextile', symbol: 'SSX', nature: 'neutral' },
];

function norm360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function formatDegreeInSign(degInSign: number): string {
  const whole = Math.floor(degInSign);
  const mins = Math.floor((degInSign - whole) * 60);
  return `${String(whole).padStart(2, '0')}°${String(mins).padStart(2, '0')}'`;
}

/**
 * Unwrapped monotonic circular collision solver for radial planet placement.
 * Separates tight stelliums (including across the 359°/0° boundary) without
 * reordering planets or causing modulo wrap spikes.
 */
export function resolveAngularCollisions(
  items: Array<{ id: string; angle: number }>,
  minSeparationDeg = 13.5,
): Record<string, number> {
  const n = items.length;
  if (n === 0) return {};
  if (n === 1) return { [items[0].id]: norm360(items[0].angle) };

  const effectiveMin = Math.min(minSeparationDeg, 360 / n - 0.25);
  const sorted = items
    .map((item) => ({ id: item.id, angle: norm360(item.angle) }))
    .sort((a, b) => a.angle - b.angle);

  for (let iter = 0; iter < 40; iter++) {
    let moved = false;

    for (let i = 0; i < n - 1; i++) {
      const gap = sorted[i + 1].angle - sorted[i].angle;
      if (gap < effectiveMin) {
        const push = (effectiveMin - gap) * 0.52;
        sorted[i].angle -= push;
        sorted[i + 1].angle += push;
        moved = true;
      }
    }

    const wrapGap = sorted[0].angle + 360 - sorted[n - 1].angle;
    if (wrapGap < effectiveMin) {
      const push = (effectiveMin - wrapGap) * 0.52;
      sorted[n - 1].angle -= push;
      sorted[0].angle += push;
      moved = true;
    }

    if (!moved) break;
  }

  const result: Record<string, number> = {};
  for (const item of sorted) {
    result[item.id] = norm360(item.angle);
  }
  return result;
}

function getBodyEclipticLongitude(body: Astronomy.Body, date: Date): number {
  const time = Astronomy.MakeTime(date);
  if (body === Astronomy.Body.Sun) {
    return norm360(Astronomy.SunPosition(time).elon);
  }
  const geo = Astronomy.GeoVector(body, time, true);
  const ecl = Astronomy.Ecliptic(geo);
  return norm360(ecl.elon);
}

function getMeanNorthNodeLongitude(date: Date): number {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const T = (jd - 2451545.0) / 36525.0;
  const omega = 125.04452 - 1934.136261 * T + 0.0020708 * T * T + (T * T * T) / 450000.0;
  return norm360(omega);
}

function getChironLongitude(date: Date): number {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const d = jd - 2451545.0;
  const a = 13.696;
  const e = 0.3791;
  const i = degToRad(6.93);
  const omegaNode = degToRad(209.35);
  const argPeri = degToRad(339.42);
  const n = 0.01944;
  const M0 = 33.42;
  const M = degToRad(norm360(M0 + n * d));

  let E = M;
  for (let k = 0; k < 6; k++) {
    E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  }
  const xv = a * (Math.cos(E) - e);
  const yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const v = Math.atan2(yv, xv);
  const r = Math.hypot(xv, yv);

  const u = v + argPeri;
  const xh = r * (Math.cos(omegaNode) * Math.cos(u) - Math.sin(omegaNode) * Math.sin(u) * Math.cos(i));
  const yh = r * (Math.sin(omegaNode) * Math.cos(u) + Math.cos(omegaNode) * Math.sin(u) * Math.cos(i));

  const time = Astronomy.MakeTime(date);
  const sunGeo = Astronomy.GeoVector(Astronomy.Body.Sun, time, true);
  const sunEcl = Astronomy.Ecliptic(sunGeo);
  const xg = xh + sunEcl.vec.x;
  const yg = yh + sunEcl.vec.y;
  return norm360(radToDeg(Math.atan2(yg, xg)));
}

function computeAnglesAndHouses(
  date: Date,
  latitude: number,
  longitude: number,
): {
  asc: number;
  mc: number;
  placidus: number[];
  wholeSign: number[];
  placidusValid: boolean;
} {
  const time = Astronomy.MakeTime(date);
  const gmstHours = Astronomy.SiderealTime(time);
  const lstDeg = norm360(gmstHours * 15 + longitude);
  const ramc = degToRad(lstDeg);
  const eps = degToRad(23.4392911);
  const lat = degToRad(latitude);

  const mcRad = Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps));
  const mc = norm360(radToDeg(mcRad));

  const ascY = Math.cos(ramc);
  const ascX = -(Math.sin(ramc) * Math.cos(eps) + Math.tan(lat) * Math.sin(eps));
  const asc = norm360(radToDeg(Math.atan2(ascY, ascX)));

  const ascSignStart = Math.floor(asc / 30) * 30;
  const wholeSign = Array.from({ length: 12 }, (_, idx) => norm360(ascSignStart + idx * 30));

  const placidusValid = Math.abs(latitude) <= 66.56;
  if (!placidusValid) {
    return { asc, mc, placidus: wholeSign, wholeSign, placidusValid: false };
  }

  const solvePlacidusCusp = (f: number, isNocturnal: boolean): number => {
    let ra = norm360(lstDeg + (isNocturnal ? 180 : 0) + f * 90);
    for (let iter = 0; iter < 10; iter++) {
      const raRad = degToRad(ra);
      const decl = Math.atan(Math.tan(eps) * Math.sin(raRad));
      const arg = Math.tan(lat) * Math.tan(decl);
      if (Math.abs(arg) >= 0.999) break;
      const ad = radToDeg(Math.asin(arg));
      const semiArc = isNocturnal ? 90 - ad : 90 + ad;
      ra = isNocturnal
        ? norm360(lstDeg + 180 - f * semiArc)
        : norm360(lstDeg + f * semiArc);
    }
    const raRad = degToRad(ra);
    return norm360(radToDeg(Math.atan2(Math.sin(raRad), Math.cos(raRad) * Math.cos(eps))));
  };

  const h11 = solvePlacidusCusp(1 / 3, false);
  const h12 = solvePlacidusCusp(2 / 3, false);
  const h2 = solvePlacidusCusp(2 / 3, true);
  const h3 = solvePlacidusCusp(1 / 3, true);

  const placidus = [
    asc, h2, h3, norm360(mc + 180), norm360(h11 + 180), norm360(h12 + 180),
    norm360(asc + 180), norm360(h2 + 180), norm360(h3 + 180), mc, h11, h12,
  ];

  return { asc, mc, placidus, wholeSign, placidusValid: true };
}

function findHouseForLongitude(lon: number, cusps: number[]): number {
  for (let i = 0; i < 12; i++) {
    const start = cusps[i];
    const end = cusps[(i + 1) % 12];
    if (start < end) {
      if (lon >= start && lon < end) return i + 1;
    } else {
      if (lon >= start || lon < end) return i + 1;
    }
  }
  return 1;
}

function computeLunarPhase(sunLon: number, moonLon: number): WesternLunarPhase {
  const angleDeg = Math.round(norm360(moonLon - sunLon) * 10) / 10;
  const illuminationPct = Math.round(((1 - Math.cos(degToRad(angleDeg))) / 2) * 100);

  let nameVi = 'Trăng Non (New Moon)';
  let nameEn = 'New Moon';
  if (angleDeg < 45) {
    nameVi = 'Trăng Non (New Moon)';
    nameEn = 'New Moon';
  } else if (angleDeg < 90) {
    nameVi = 'Trăng Lưỡi Liềm Đầu Tháng';
    nameEn = 'Waxing Crescent';
  } else if (angleDeg < 135) {
    nameVi = 'Trăng Thượng Huyền';
    nameEn = 'First Quarter';
  } else if (angleDeg < 180) {
    nameVi = 'Trăng Khuyết Đầu Tháng';
    nameEn = 'Waxing Gibbous';
  } else if (angleDeg < 225) {
    nameVi = 'Trăng Tròn (Full Moon)';
    nameEn = 'Full Moon';
  } else if (angleDeg < 270) {
    nameVi = 'Trăng Khuyết Cuối Tháng';
    nameEn = 'Waning Gibbous';
  } else if (angleDeg < 315) {
    nameVi = 'Trăng Hạ Huyền';
    nameEn = 'Last Quarter';
  } else {
    nameVi = 'Trăng Tàn (Balsamic)';
    nameEn = 'Waning Crescent';
  }

  return { angleDeg, nameVi, nameEn, illuminationPct };
}

export function calculateWesternChart(
  input: BirthInput,
  requestedHouseSystem: HouseSystem = 'placidus',
): WesternChart {
  const [yStr, mStr, dStr] = input.birthDate.split('-');
  const year = Number(yStr) || 1996;
  const month = Number(mStr) || 8;
  const day = Number(dStr) || 18;

  const warnings: Array<{ vi: string; en: string }> = [];
  let hour = 12;
  let minute = 0;
  const hasTime = Boolean(input.birthTimeKnown && input.birthTime);

  if (hasTime && input.birthTime) {
    const [hStr, minStr] = input.birthTime.split(':');
    hour = Number(hStr) || 0;
    minute = Number(minStr) || 0;
  } else {
    warnings.push({
      vi: 'Chưa rõ giờ sinh — ẩn Cung Mọc (Ascendant), Thiên Đỉnh (MC) và 12 Nhà; tọa độ hành tinh tính theo giữa trưa địa phương (Mặt Trăng có thể dao động ±6°).',
      en: 'Birth time unknown — Ascendant, Midheaven, and 12 Houses are hidden; planetary coordinates are calculated for local noon (Moon may vary ±6°).',
    });
  }

  const utcMs = Date.UTC(year, month - 1, day, hour, minute, 0) - input.timezoneOffset * 3600_000;
  const birthUtc = new Date(utcMs);
  const nextHourUtc = new Date(utcMs + 3600_000);

  let ascendant: number | null = null;
  let midheaven: number | null = null;
  let housesPlacidus: number[] = [];
  let housesWholeSign: number[] = [];
  let effectiveHouseSystem: HouseSystem = requestedHouseSystem;

  if (hasTime) {
    const angles = computeAnglesAndHouses(birthUtc, input.latitude, input.longitude);
    ascendant = Math.round(angles.asc * 100) / 100;
    midheaven = Math.round(angles.mc * 100) / 100;
    housesPlacidus = angles.placidus;
    housesWholeSign = angles.wholeSign;

    if (!angles.placidusValid) {
      effectiveHouseSystem = 'whole_sign';
      warnings.push({
        vi: `Vĩ độ nơi sinh (${Math.abs(input.latitude).toFixed(2)}°) vượt ngưỡng 66.56° — hệ thống Nhà Placidus bị gãy toán học tại vùng cực, tự động chuyển sang Whole Sign.`,
        en: `Birth latitude (${Math.abs(input.latitude).toFixed(2)}°) exceeds 66.56° — Placidus houses break down near polar circles; automatically switched to Whole Sign.`,
      });
    }
  }

  const buildPlanetEntry = (
    id: string,
    nameVi: string,
    nameEn: string,
    symbol: string,
    lon: number,
    retrograde: boolean,
  ): WesternPlanet => {
    const safeLon = Number.isFinite(lon) ? norm360(lon) : 0;
    const signIndex = Math.floor(safeLon / 30) % 12;
    const sign = ZODIAC_SIGNS[signIndex];
    const degreeInSign = safeLon - signIndex * 30;
    return {
      id,
      nameVi,
      nameEn,
      symbol,
      longitude: Math.round(safeLon * 100) / 100,
      signIndex,
      signVi: sign.vi,
      signEn: sign.en,
      signSymbol: sign.symbol,
      degreeInSign: Math.round(degreeInSign * 100) / 100,
      formattedDegree: formatDegreeInSign(degreeInSign),
      retrograde,
      housePlacidus: hasTime ? findHouseForLongitude(safeLon, housesPlacidus) : null,
      houseWholeSign: hasTime ? findHouseForLongitude(safeLon, housesWholeSign) : null,
      element: sign.element,
      quality: sign.quality,
    };
  };

  const planets: WesternPlanet[] = PLANET_DEFS.map((def) => {
    const lonNow = getBodyEclipticLongitude(def.body, birthUtc);
    const lonLater = getBodyEclipticLongitude(def.body, nextHourUtc);
    let delta = lonLater - lonNow;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const retrograde = def.id !== 'sun' && def.id !== 'moon' && delta < 0;
    return buildPlanetEntry(def.id, def.nameVi, def.nameEn, def.symbol, lonNow, retrograde);
  });

  const northNodeLon = getMeanNorthNodeLongitude(birthUtc);
  const southNodeLon = norm360(northNodeLon + 180);
  const chironLon = getChironLongitude(birthUtc);
  const chironLater = getChironLongitude(nextHourUtc);
  let chironDelta = chironLater - chironLon;
  if (chironDelta > 180) chironDelta -= 360;
  if (chironDelta < -180) chironDelta += 360;

  planets.push(
    buildPlanetEntry('north_node', 'Nút Bắc (La Hầu)', 'North Node', 'NN', northNodeLon, true),
    buildPlanetEntry('south_node', 'Nút Nam (Kế Đô)', 'South Node', 'SN', southNodeLon, true),
    buildPlanetEntry('chiron', 'Chiron', 'Chiron', 'CHI', chironLon, chironDelta < 0),
  );

  // Elements & Qualities distribution (weighted classical Kerykeion scoring)
  const WEIGHTS: Record<string, number> = {
    sun: 2,
    moon: 2,
    mercury: 1.5,
    venus: 1.5,
    mars: 1.5,
    jupiter: 1,
    saturn: 1,
    uranus: 1,
    neptune: 1,
    pluto: 1,
  };
  const elemScores: Record<'Fire' | 'Earth' | 'Air' | 'Water', number> = {
    Fire: 0,
    Earth: 0,
    Air: 0,
    Water: 0,
  };
  const qualScores: Record<WesternQuality, number> = {
    Cardinal: 0,
    Fixed: 0,
    Mutable: 0,
  };

  for (const p of planets) {
    const w = WEIGHTS[p.id];
    if (!w) continue;
    elemScores[p.element] += w;
    qualScores[p.quality] += w;
  }
  if (ascendant !== null) {
    const ascSignObj = ZODIAC_SIGNS[Math.floor(ascendant / 30) % 12];
    elemScores[ascSignObj.element] += 2;
    qualScores[ascSignObj.quality] += 2;
  }
  if (midheaven !== null) {
    const mcSignObj = ZODIAC_SIGNS[Math.floor(midheaven / 30) % 12];
    elemScores[mcSignObj.element] += 1;
    qualScores[mcSignObj.quality] += 1;
  }

  const totalElem = Object.values(elemScores).reduce((a, b) => a + b, 0) || 1;
  const elementsDistribution: WesternElementQualityStat[] = [
    { key: 'Fire', labelVi: 'Lửa (Fire)', labelEn: 'Fire', score: elemScores.Fire, percentage: Math.round((elemScores.Fire / totalElem) * 100) },
    { key: 'Earth', labelVi: 'Đất (Earth)', labelEn: 'Earth', score: elemScores.Earth, percentage: Math.round((elemScores.Earth / totalElem) * 100) },
    { key: 'Air', labelVi: 'Khí (Air)', labelEn: 'Air', score: elemScores.Air, percentage: Math.round((elemScores.Air / totalElem) * 100) },
    { key: 'Water', labelVi: 'Nước (Water)', labelEn: 'Water', score: elemScores.Water, percentage: Math.round((elemScores.Water / totalElem) * 100) },
  ];

  const totalQual = Object.values(qualScores).reduce((a, b) => a + b, 0) || 1;
  const qualitiesDistribution: WesternElementQualityStat[] = [
    { key: 'Cardinal', labelVi: 'Tiên phong (Cardinal)', labelEn: 'Cardinal', score: qualScores.Cardinal, percentage: Math.round((qualScores.Cardinal / totalQual) * 100) },
    { key: 'Fixed', labelVi: 'Cố định (Fixed)', labelEn: 'Fixed', score: qualScores.Fixed, percentage: Math.round((qualScores.Fixed / totalQual) * 100) },
    { key: 'Mutable', labelVi: 'Biến đổi (Mutable)', labelEn: 'Mutable', score: qualScores.Mutable, percentage: Math.round((qualScores.Mutable / totalQual) * 100) },
  ];

  const sunLon = planets.find((p) => p.id === 'sun')?.longitude ?? 0;
  const moonLon = planets.find((p) => p.id === 'moon')?.longitude ?? 0;
  const lunarPhase = computeLunarPhase(sunLon, moonLon);

  const activeCusps = effectiveHouseSystem === 'placidus' ? housesPlacidus : housesWholeSign;
  const houseCuspsDetailed: WesternHouseCuspDetail[] = activeCusps.map((lon, idx) => {
    const safeLon = norm360(lon);
    const signIndex = Math.floor(safeLon / 30) % 12;
    const sign = ZODIAC_SIGNS[signIndex];
    const degInSign = safeLon - signIndex * 30;
    return {
      house: idx + 1,
      longitude: Math.round(safeLon * 100) / 100,
      signIndex,
      signCode: sign.symbol,
      signVi: sign.vi,
      signEn: sign.en,
      degreeInSign: Math.round(degInSign * 100) / 100,
      formattedDegree: formatDegreeInSign(degInSign),
    };
  });

  const aspectBodies = [
    ...planets.map((p) => ({ id: p.id, nameEn: p.nameEn, nameVi: p.nameVi, lon: p.longitude })),
    ...(ascendant !== null
      ? [{ id: 'asc', nameEn: 'Ascendant', nameVi: 'Cung Mọc (ASC)', lon: ascendant }]
      : []),
    ...(midheaven !== null
      ? [{ id: 'mc', nameEn: 'Midheaven', nameVi: 'Thiên Đỉnh (MC)', lon: midheaven }]
      : []),
  ];

  const aspects: WesternAspect[] = [];
  for (let i = 0; i < aspectBodies.length; i++) {
    for (let j = i + 1; j < aspectBodies.length; j++) {
      const a = aspectBodies[i];
      const b = aspectBodies[j];
      if (
        (a.id === 'north_node' && b.id === 'south_node') ||
        (a.id === 'south_node' && b.id === 'north_node')
      ) {
        continue;
      }
      let diff = Math.abs(a.lon - b.lon);
      if (diff > 180) diff = 360 - diff;

      for (const def of ASPECT_DEFS) {
        const orb = Math.abs(diff - def.angle);
        if (orb <= def.orb) {
          aspects.push({
            planetA: a.nameEn,
            planetB: b.nameEn,
            planetAVi: a.nameVi,
            planetBVi: b.nameVi,
            type: def.type,
            nameVi: def.nameVi,
            nameEn: def.nameEn,
            symbol: def.symbol,
            angle: Math.round(diff * 10) / 10,
            orb: Math.round(orb * 100) / 100,
            nature: def.nature,
          });
          break;
        }
      }
    }
  }
  aspects.sort((a, b) => a.orb - b.orb);

  const now = new Date();
  const transits = PLANET_DEFS.slice(0, 7).map((def) => {
    const lon = getBodyEclipticLongitude(def.body, now);
    const sIdx = Math.floor(lon / 30) % 12;
    const sign = ZODIAC_SIGNS[sIdx];
    return {
      id: def.id,
      nameVi: def.nameVi,
      nameEn: def.nameEn,
      symbol: def.symbol,
      longitude: Math.round(lon * 100) / 100,
      signVi: sign.vi,
      signEn: sign.en,
      formattedDegree: formatDegreeInSign(lon - sIdx * 30),
    };
  });

  const ascSign = ascendant !== null ? ZODIAC_SIGNS[Math.floor(ascendant / 30) % 12] : null;
  const mcSign = midheaven !== null ? ZODIAC_SIGNS[Math.floor(midheaven / 30) % 12] : null;

  return {
    input,
    houseSystem: requestedHouseSystem,
    effectiveHouseSystem,
    ascendant,
    midheaven,
    ascendantSignVi: ascSign ? ascSign.vi : null,
    ascendantSignEn: ascSign ? ascSign.en : null,
    midheavenSignVi: mcSign ? mcSign.vi : null,
    midheavenSignEn: mcSign ? mcSign.en : null,
    housesPlacidus,
    housesWholeSign,
    houseCuspsDetailed,
    planets,
    aspects,
    elementsDistribution,
    qualitiesDistribution,
    lunarPhase,
    transits,
    warnings,
  };
}
