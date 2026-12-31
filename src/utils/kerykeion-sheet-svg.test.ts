import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateWesternChart } from '../engines/western.ts';
import { calculateZiWeiChart } from '../engines/ziwei.ts';
import { DEFAULT_BIRTH_INPUT } from '../engines/types.ts';
import { buildKerykeionSheetSvg, type KerykeionTheme } from './kerykeion-sheet-svg.ts';
import { buildZiWeiSheetSvg } from './ziwei-sheet-svg.ts';

const RAW_UNICODE_ZODIAC_RE = /[\u2648-\u2653]/;

test('buildKerykeionSheetSvg outputs pure vector SVG across all 3 themes with zero raw Unicode zodiac emojis and supports anonymization', () => {
  const chart = calculateWesternChart(DEFAULT_BIRTH_INPUT, 'placidus');
  const themes: KerykeionTheme[] = ['classic', 'dark', 'bw'];

  for (const theme of themes) {
    const out = buildKerykeionSheetSvg({
      chart,
      lang: 'vi',
      theme,
      anonymized: false,
    });
    assert.equal(out.width, 1560);
    assert.equal(out.height, 940);
    assert.ok(out.svg.includes('<svg '));
    assert.ok(out.svg.includes('</svg>'));
    assert.ok(out.svg.includes('<path '), `Expected vector SVG <path> glyphs in theme=${theme}`);
    assert.ok(
      !RAW_UNICODE_ZODIAC_RE.test(out.svg),
      `Unexpected raw Unicode zodiac emoji found in theme=${theme}`,
    );
    assert.ok(out.svg.includes(DEFAULT_BIRTH_INPUT.name));
  }

  const anon = buildKerykeionSheetSvg({
    chart,
    lang: 'en',
    theme: 'classic',
    anonymized: true,
  });
  assert.ok(!anon.svg.includes(DEFAULT_BIRTH_INPUT.name));
});

test('buildZiWeiSheetSvg generates full 4x4 board SVG in Dó Paper and Night Ink modes with anonymization', () => {
  const chart = calculateZiWeiChart(DEFAULT_BIRTH_INPUT, {
    school: 'nam_phai',
    leapMonthMode: 'split_15',
    lateZiMode: 'next_day',
    lunarTimezone: 7,
  });
  const lifeBranch = chart.palaces.find((p) => p.isLifePalace)?.branchIndex ?? 0;

  const light = buildZiWeiSheetSvg({
    chart,
    lang: 'vi',
    dark: false,
    anonymized: false,
    selectedBranch: lifeBranch,
    schoolLabel: 'Nam Phái',
  });
  assert.equal(light.width, 1440);
  assert.equal(light.height, 1040);
  assert.ok(light.svg.includes('<svg ') && light.svg.includes('</svg>'));
  assert.ok(light.svg.includes(DEFAULT_BIRTH_INPUT.name));

  const darkAnon = buildZiWeiSheetSvg({
    chart,
    lang: 'en',
    dark: true,
    anonymized: true,
    selectedBranch: lifeBranch,
    schoolLabel: 'Southern School',
  });
  assert.ok(darkAnon.svg.includes('#14110F'));
  assert.ok(!darkAnon.svg.includes(DEFAULT_BIRTH_INPUT.name));
});
