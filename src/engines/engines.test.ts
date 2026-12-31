import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { convertSolarToLunar } from './lunar-utc7.ts';
import { calculateZiWeiChart, computePalaceStemsNguHoDon } from './ziwei.ts';
import { calculateBaZiChart } from './bazi.ts';
import { expandLuckPillarAnnuals, detectBranchInteractions } from './bazi-interactions.ts';
import { calculateWesternChart, resolveAngularCollisions } from './western.ts';
import {
  computeZodiacCompatibility,
  getDailyGuidanceForSign,
  getZodiacSignFromBirthDate,
  ZODIAC_PROFILES,
} from './zodiac.ts';
import { FULL_TAROT_DECK } from './tarot-deck-data.ts';
import { drawTarotSpread, linkTarotToNatalChart } from './tarot.ts';
import { RECTIFICATION_QUESTIONS, scoreRectificationAnswers } from './rectification.ts';
import { DEFAULT_BIRTH_INPUT, type BirthInput } from './types.ts';

test('UTC+7 Lunar conversion handles Vietnamese Tet date accurately', () => {
  const tet2024 = convertSolarToLunar(2024, 2, 10, 10, 0, 7, true);
  assert.equal(tet2024.lunarYear, 2024);
  assert.equal(tet2024.lunarMonth, 1);
  assert.equal(tet2024.lunarDay, 1);
});

test('Late Zi hour (23:30) rolls lunar day forward when lateZiMode is next_day', () => {
  const sameDay = convertSolarToLunar(1996, 8, 18, 23, 30, 7, false);
  const nextDay = convertSolarToLunar(1996, 8, 18, 23, 30, 7, true);
  assert.notEqual(sameDay.lunarDay, nextDay.lunarDay);
});

test('Zi Wei Ngũ Hổ Độn computes all 12 palace stems accurately (Can Tý === Can Dần, Can Sửu === Can Mão)', () => {
  // All 5 year-stem pairs: [yearStems, expectedTigerStem]
  // Giáp(0)/Kỷ(5)->Bính(2), Ất(1)/Canh(6)->Mậu(4), Bính(2)/Tân(7)->Canh(6), Đinh(3)/Nhâm(8)->Nhâm(8), Mậu(4)/Quý(9)->Giáp(0)
  const expectedTigerStems = [2, 4, 6, 8, 0, 2, 4, 6, 8, 0];
  for (let yearStem = 0; yearStem < 10; yearStem++) {
    const stems = computePalaceStemsNguHoDon(yearStem);
    assert.equal(stems.length, 12);
    // Dần = index 2
    assert.equal(stems[2], expectedTigerStems[yearStem], `Tiger stem mismatch for yearStem ${yearStem}`);
    // Tý (0) === Dần (2), Sửu (1) === Mão (3)
    assert.equal(stems[0], stems[2], `Tý stem must equal Dần stem for yearStem ${yearStem}`);
    assert.equal(stems[1], stems[3], `Sửu stem must equal Mão stem for yearStem ${yearStem}`);
    // Sequential increment around the 12 palaces starting from Dần (2 -> 3 -> ... -> 11 -> 0 -> 1)
    for (let offset = 0; offset < 12; offset++) {
      const branchIdx = (2 + offset) % 12;
      assert.equal(stems[branchIdx], (expectedTigerStems[yearStem] + offset) % 10);
    }
  }
});

test('Zi Wei engine places 12 distinct palaces with 4-layer Si Hua, Flying Stars, and pattern detection', () => {
  const chart = calculateZiWeiChart(
    DEFAULT_BIRTH_INPUT,
    {
      school: 'nam_phai',
      leapMonthMode: 'split_15',
      lateZiMode: 'next_day',
      lunarTimezone: 7,
    },
    { activeMajorLimitBranch: 2, activeAnnualYear: 2026 },
  );
  assert.equal(chart.palaces.length, 12);
  assert.equal(chart.palaces.filter((p) => p.isLifePalace).length, 1);
  assert.equal(chart.palaces.filter((p) => p.isBodyPalace).length, 1);
  assert.equal(chart.palaces.filter((p) => p.isLaiNhanPalace).length, 1);
  assert.equal(chart.birthYearMutagens.length, 4);
  assert.equal(chart.majorLimitMutagens.length, 4);
  assert.equal(chart.annualMutagens.length, 4);
  assert.equal(chart.activeMajorLimitBranch, 2);
  assert.equal(chart.activeAnnualYear, 2026);
  assert.ok(Array.isArray(chart.patterns));
  // Every palace carries 4 flying mutagens originating from its Ngũ Hổ Độn stem
  for (const p of chart.palaces) {
    assert.equal(p.flyingMutagens.length, 4);
  }
});

test('Zi Wei school config produces distinct Geng-stem Four Transformations in both Natal and Flying Stars', () => {
  const gengInput: BirthInput = { ...DEFAULT_BIRTH_INPUT, birthDate: '1990-05-15' };
  const nam = calculateZiWeiChart(gengInput, {
    school: 'nam_phai',
    leapMonthMode: 'split_15',
    lateZiMode: 'next_day',
    lunarTimezone: 7,
  });
  const bac = calculateZiWeiChart(gengInput, {
    school: 'bac_phai',
    leapMonthMode: 'split_15',
    lateZiMode: 'next_day',
    lunarTimezone: 7,
  });
  const namKhoa = nam.birthYearMutagens.find((m) => m.mutagen === 'Hóa Khoa')?.starName;
  const bacKhoa = bac.birthYearMutagens.find((m) => m.mutagen === 'Hóa Khoa')?.starName;
  assert.ok(namKhoa && bacKhoa);
  assert.notEqual(namKhoa, bacKhoa);

  // Also verify any palace with Canh (stemIndex 6) flies different Hóa Khoa star per school
  const namCanhPalace = nam.palaces.find((p) => p.stemIndex === 6);
  const bacCanhPalace = bac.palaces.find((p) => p.stemIndex === 6);
  assert.ok(namCanhPalace && bacCanhPalace);
  const namFlyKhoa = namCanhPalace.flyingMutagens.find((f) => f.mutagen === 'Hóa Khoa')?.starName;
  const bacFlyKhoa = bacCanhPalace.flyingMutagens.find((f) => f.mutagen === 'Hóa Khoa')?.starName;
  assert.notEqual(namFlyKhoa, bacFlyKhoa);
});

test('BaZi engine computes True Apparent Solar Time, Solar Term, Day Master, Useful God, and 8 Luck Pillars', () => {
  const chart = calculateBaZiChart(DEFAULT_BIRTH_INPUT);
  assert.ok(chart.pillars.year.stem && chart.pillars.month.stem && chart.pillars.day.stem);
  assert.ok(chart.pillars.hour !== null);
  assert.ok(chart.dayMaster.strengthScore >= 0 && chart.dayMaster.strengthScore <= 100);
  assert.equal(chart.elementsBreakdown.length, 5);
  assert.ok(chart.usefulGod.dungThan.length >= 1);
  assert.equal(chart.luckPillars.length, 8);
});

test('BaZi switches cleanly to Three Pillars mode (hour = null) when birth time is unknown', () => {
  const unknownTime: BirthInput = { ...DEFAULT_BIRTH_INPUT, birthTimeKnown: false, birthTime: null };
  const chart = calculateBaZiChart(unknownTime);
  assert.equal(chart.pillars.hour, null);
  assert.ok(chart.warnings.length >= 1);
});

test('BaZi annual pillars and branch interactions detect Lục Xung, Lục Hợp, Tam Hợp, Hình, and Hại accurately', () => {
  const natalPillars = [
    { labelVi: 'Trụ Năm', labelEn: 'Year', branch: 'Tý' },
    { labelVi: 'Trụ Ngày', labelEn: 'Day', branch: 'Thìn' },
  ];
  const clash = detectBranchInteractions('Ngọ', natalPillars);
  assert.ok(clash.some((i) => i.type === 'luc_xung' && i.branches.includes('Tý')));

  const sixHarmony = detectBranchInteractions('Sửu', natalPillars);
  assert.ok(sixHarmony.some((i) => i.type === 'luc_hop' && i.branches.includes('Tý')));

  const trine = detectBranchInteractions('Thân', natalPillars);
  assert.ok(
    trine.some(
      (i) => i.type === 'tam_hop' && i.branches.includes('Tý') && i.branches.includes('Thìn'),
    ),
  );

  const punishment = detectBranchInteractions('Mão', natalPillars);
  assert.ok(punishment.some((i) => i.type === 'tuong_hinh' && i.branches.includes('Tý')));

  const harm = detectBranchInteractions('Mùi', natalPillars);
  assert.ok(harm.some((i) => i.type === 'tuong_hai' && i.branches.includes('Tý')));

  const chart = calculateBaZiChart(DEFAULT_BIRTH_INPUT);
  const annuals = expandLuckPillarAnnuals(
    { ...chart.luckPillars[0], startYear: 2020, startAge: 24 },
    'Giáp',
    chart.pillars,
  );
  assert.equal(annuals.length, 10);
  assert.equal(annuals[0].year, 2020);
  assert.equal(annuals[9].year, 2029);
  assert.equal(annuals[0].branch, 'Tý');
});

test('Western Astrology engine calculates 13 bodies, distributions, lunar phase, and collision-free angles', () => {
  const chart = calculateWesternChart(DEFAULT_BIRTH_INPUT, 'placidus');
  assert.equal(chart.planets.length, 13);
  for (const p of chart.planets) {
    assert.ok(Number.isFinite(p.longitude), `Expected finite longitude for ${p.id}`);
    assert.ok(p.longitude >= 0 && p.longitude < 360);
  }
  assert.equal(chart.housesPlacidus.length, 12);
  assert.equal(chart.housesWholeSign.length, 12);
  assert.equal(chart.houseCuspsDetailed.length, 12);
  assert.ok(chart.ascendant !== null && chart.midheaven !== null);
  assert.equal(chart.elementsDistribution.length, 4);
  assert.equal(chart.qualitiesDistribution.length, 3);
  assert.ok(chart.lunarPhase.illuminationPct >= 0 && chart.lunarPhase.illuminationPct <= 100);

  // Test collision avoidance separates 5 tightly clustered planets within 6°
  const resolved = resolveAngularCollisions(
    [
      { id: 'p1', angle: 10.0 },
      { id: 'p2', angle: 11.2 },
      { id: 'p3', angle: 12.5 },
      { id: 'p4', angle: 14.0 },
      { id: 'p5', angle: 15.8 },
    ],
    12,
  );
  const angles = ['p1', 'p2', 'p3', 'p4', 'p5'].map((id) => resolved[id]);
  const angDist = (x: number, y: number) => {
    const d = Math.abs(x - y) % 360;
    return Math.min(d, 360 - d);
  };
  for (let i = 0; i < angles.length; i++) {
    for (let j = i + 1; j < angles.length; j++) {
      assert.ok(
        angDist(angles[i], angles[j]) >= 11.5,
        `Expected p${i + 1}-p${j + 1} separated >= 11.5°, got ${angDist(angles[i], angles[j])}`,
      );
    }
  }
});

test('Western Astrology auto-warns and falls back to Whole Sign at Arctic latitude (> 66.56 deg)', () => {
  const arctic: BirthInput = { ...DEFAULT_BIRTH_INPUT, latitude: 69.65, longitude: 18.96, timezoneOffset: 1 };
  const chart = calculateWesternChart(arctic, 'placidus');
  assert.equal(chart.effectiveHouseSystem, 'whole_sign');
  assert.ok(chart.warnings.length >= 1);
});

test('Zodiac engine provides 12 signs, accurate birth date mapping, daily guidance, and scored compatibility', () => {
  assert.equal(ZODIAC_PROFILES.length, 12);
  const leo = getZodiacSignFromBirthDate('1996-08-18');
  assert.equal(leo.id, 'leo');
  const guide = getDailyGuidanceForSign(leo);
  assert.ok(guide.dailyVi.length > 10 && guide.weeklyEn.length > 10);
  const compat = computeZodiacCompatibility('leo', 'sagittarius');
  assert.ok(compat.aspectVi.length > 0 && compat.summaryEn.length > 10);
  assert.ok(compat.overallScore >= 40 && compat.overallScore <= 98);
  assert.ok(compat.subScores.love >= 40 && compat.subScores.love <= 98);
  assert.ok(compat.subScores.communication >= 40 && compat.subScores.communication <= 98);
  assert.ok(compat.subScores.values >= 40 && compat.subScores.values <= 98);
  assert.ok(compat.subScores.trust >= 40 && compat.subScores.trust <= 98);
});

test('Tarot engine has all 78 unique RWS cards with unified .jpg paths present on disk and draws 10 unique Celtic Cross cards', () => {
  assert.equal(FULL_TAROT_DECK.length, 78);
  const uniqueIds = new Set(FULL_TAROT_DECK.map((c) => c.id));
  const uniqueSlugs = new Set(FULL_TAROT_DECK.map((c) => c.slug));
  assert.equal(uniqueIds.size, 78);
  assert.equal(uniqueSlugs.size, 78);

  const publicTarotDir = path.join(process.cwd(), 'public', 'assets', 'tarot');
  for (const card of FULL_TAROT_DECK) {
    assert.equal(card.slug, card.id);
    assert.equal(card.imagePath, `/assets/tarot/${card.id}.jpg`);
    const diskPath = path.join(publicTarotDir, `${card.slug}.jpg`);
    assert.ok(fs.existsSync(diskPath), `Missing tarot scan on disk: ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 4000, `Tarot scan looks too small/corrupt: ${diskPath}`);
  }

  const celtic = drawTarotSpread('celtic_cross', true);
  assert.equal(celtic.length, 10);
  assert.equal(new Set(celtic.map((c) => c.card.id)).size, 10);

  const western = calculateWesternChart(DEFAULT_BIRTH_INPUT, 'placidus');
  const links = linkTarotToNatalChart(celtic, western);
  assert.equal(links.length, 10);
  assert.ok(links[0].bridgeNoteVi.length > 10);
});

test('Birth Hour Rectification engine has 16 questions and returns 12 ranked branches', () => {
  assert.equal(RECTIFICATION_QUESTIONS.length, 16);
  const answers: Record<string, string> = {};
  for (const q of RECTIFICATION_QUESTIONS) {
    answers[q.id] = q.options[0].id;
  }
  const ranked = scoreRectificationAnswers(answers);
  assert.equal(ranked.length, 12);
  assert.ok(ranked[0].score >= ranked[11].score);
});
