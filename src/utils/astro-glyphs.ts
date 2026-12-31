export const ZODIAC_GLYPH_KEYS = [
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpio',
  'sagittarius',
  'capricorn',
  'aquarius',
  'pisces',
] as const;

export type ZodiacGlyphKey = (typeof ZODIAC_GLYPH_KEYS)[number];

export interface AstroGlyphDef {
  paths: string[];
  dots?: Array<{ cx: number; cy: number; r: number }>;
}

/**
 * Pure SVG vector paths in a 24x24 coordinate frame.
 * Shared across WesternChartView, Kerykeion SVG/PNG export, and ZodiacEmblemSvg
 * so zero raw Unicode zodiac emojis (U+2648..U+2653) are ever rendered.
 */
export const ASTRO_GLYPHS: Record<string, AstroGlyphDef> = {
  // 12 Zodiac Signs
  aries: {
    paths: ['M12 20V9C12 5.5 9.5 4 7 4C4.8 4 3.5 5.5 4 7.5', 'M12 9C12 5.5 14.5 4 17 4C19.2 4 20.5 5.5 20 7.5'],
  },
  taurus: {
    paths: ['M6 4.5C7 8 9.2 9.5 12 9.5C14.8 9.5 17 8 18 4.5', 'M12 9.5A5.2 5.2 0 1 0 12 19.9A5.2 5.2 0 1 0 12 9.5'],
  },
  gemini: {
    paths: ['M5 5.5C8 7 16 7 19 5.5', 'M5 18.5C8 17 16 17 19 18.5', 'M9.2 6.5V17.5', 'M14.8 6.5V17.5'],
  },
  cancer: {
    paths: [
      'M6.5 9.5A2.7 2.7 0 1 0 11.9 9.5A2.7 2.7 0 1 0 6.5 9.5',
      'M7.5 7.2C10.5 4.8 16.5 5.2 19 9',
      'M12.1 14.5A2.7 2.7 0 1 0 17.5 14.5A2.7 2.7 0 1 0 12.1 14.5',
      'M16.5 16.8C13.5 19.2 7.5 18.8 5 15',
    ],
  },
  leo: {
    paths: [
      'M5.5 14.5A2.6 2.6 0 1 0 10.7 14.5A2.6 2.6 0 1 0 5.5 14.5',
      'M9.8 12.5C10.2 7.5 13 4.8 15.8 5.2C18.5 5.6 19.2 8.8 17.2 12.5C15.5 15.7 15.2 18.5 17.6 19.2C19 19.6 20 18.6 20 17.4',
    ],
  },
  virgo: {
    paths: [
      'M4.5 6.5V16.5',
      'M4.5 9.5C5.8 6.8 8.2 6.8 8.5 9.5V16.5',
      'M8.5 9.5C9.8 6.8 12.2 6.8 12.5 9.5V16.5',
      'M12.5 9.5C14 6.8 16.8 7 16.8 10.2C16.8 13.8 14.2 16.8 11.2 19',
      'M12.5 15.5C14.2 16.8 16.8 17.8 19.5 18.5',
    ],
  },
  libra: {
    paths: ['M4 18.5H20', 'M4 14.8H8.4A4 4 0 1 1 15.6 14.8H20'],
  },
  scorpio: {
    paths: [
      'M4 6.5V16.5',
      'M4 9.5C5.3 6.8 7.6 6.8 8 9.5V16.5',
      'M8 9.5C9.3 6.8 11.6 6.8 12 9.5V16.5',
      'M12 9.5C13.3 6.8 15.6 6.8 16 9.5V15.5C16 17.6 17.8 18.5 19.5 17.2',
      'M17.5 16.2L20 16.8L18.8 19.2',
    ],
  },
  sagittarius: {
    paths: ['M5.5 18.5L18.5 5.5', 'M12.5 5.5H18.5V11.5', 'M8.5 11.5L13 16'],
  },
  capricorn: {
    paths: [
      'M4.5 6.5L8.2 15.5L11.8 7.5C12.8 5.5 15.5 5.8 15.5 8.8V14.5C15.5 17.5 13 19.5 10.5 19',
      'M15.5 13.5A2.7 2.7 0 1 1 15.5 18.9A2.7 2.7 0 1 1 15.5 13.5',
    ],
  },
  aquarius: {
    paths: ['M4 10L7.2 7.5L10.4 10L13.6 7.5L16.8 10L20 7.5', 'M4 15.8L7.2 13.3L10.4 15.8L13.6 13.3L16.8 15.8L20 13.3'],
  },
  pisces: {
    paths: ['M6.5 5C9.5 8.2 9.5 15.8 6.5 19', 'M17.5 5C14.5 8.2 14.5 15.8 17.5 19', 'M5 12H19'],
  },

  // Planets & Points
  sun: {
    paths: ['M12 4.5A7.5 7.5 0 1 0 12 19.5A7.5 7.5 0 1 0 12 4.5'],
    dots: [{ cx: 12, cy: 12, r: 1.7 }],
  },
  moon: {
    paths: ['M15.5 5.2A7 7 0 1 0 15.5 18.8A5.4 5.4 0 1 1 15.5 5.2Z'],
  },
  mercury: {
    paths: [
      'M8.5 4.2C9.5 6.4 14.5 6.4 15.5 4.2',
      'M12 6.8A3.8 3.8 0 1 0 12 14.4A3.8 3.8 0 1 0 12 6.8',
      'M12 14.4V20',
      'M9 17.4H15',
    ],
  },
  venus: {
    paths: ['M12 4.5A4.6 4.6 0 1 0 12 13.7A4.6 4.6 0 1 0 12 4.5', 'M12 13.7V20', 'M8.8 17H15.2'],
  },
  mars: {
    paths: ['M9.5 9.8A4.6 4.6 0 1 0 9.5 19A4.6 4.6 0 1 0 9.5 9.8', 'M13 11L18.5 5.5', 'M14 5.5H18.5V10'],
  },
  jupiter: {
    paths: ['M6.5 8.5C7.2 5.8 10.6 5.5 11.4 8C12 10.5 9.2 13 6.5 14.5H17.5', 'M14.5 5.5V19.5'],
  },
  saturn: {
    paths: ['M7.5 4.5V16.5', 'M5.5 7.5H11', 'M7.5 11.5C9.5 8.5 14 8.5 14.2 12C14.3 15 11.5 17.5 13.5 19C14.8 19.8 16.5 19 17.2 17.6'],
  },
  uranus: {
    paths: ['M6.5 5.5V13.5', 'M17.5 5.5V13.5', 'M6.5 9.5H17.5', 'M12 5.5V14.2', 'M12 14.2A2.6 2.6 0 1 0 12 19.4A2.6 2.6 0 1 0 12 14.2'],
  },
  neptune: {
    paths: ['M6.5 6V10.5C6.5 13.2 8.8 14.5 12 14.5C15.2 14.5 17.5 13.2 17.5 10.5V6', 'M12 4.8V19.5', 'M8.8 17.2H15.2'],
  },
  pluto: {
    paths: [
      'M12 5.2A2.6 2.6 0 1 0 12 10.4A2.6 2.6 0 1 0 12 5.2',
      'M7 10.5C7.2 13.8 9.2 15.2 12 15.2C14.8 15.2 16.8 13.8 17 10.5',
      'M12 15.2V20',
      'M9 17.8H15',
    ],
  },
  north_node: {
    paths: [
      'M6.2 16.8A2.1 2.1 0 1 0 10.4 16.8A2.1 2.1 0 1 0 6.2 16.8',
      'M13.6 16.8A2.1 2.1 0 1 0 17.8 16.8A2.1 2.1 0 1 0 13.6 16.8',
      'M8.3 14.8C6.5 10 8.5 5.5 12 5.5C15.5 5.5 17.5 10 15.7 14.8',
    ],
  },
  south_node: {
    paths: [
      'M6.2 7.2A2.1 2.1 0 1 0 10.4 7.2A2.1 2.1 0 1 0 6.2 7.2',
      'M13.6 7.2A2.1 2.1 0 1 0 17.8 7.2A2.1 2.1 0 1 0 13.6 7.2',
      'M8.3 9.2C6.5 14 8.5 18.5 12 18.5C15.5 18.5 17.5 14 15.7 9.2',
    ],
  },
  chiron: {
    paths: ['M10.5 14.2A3 3 0 1 0 10.5 20.2A3 3 0 1 0 10.5 14.2', 'M10.5 4.5V14.2', 'M10.5 9.5L16 5.2', 'M10.5 9.5L16 13.5'],
  },
  asc: {
    paths: ['M5 17.5L9.5 6.5L14 17.5', 'M6.8 13.8H12.2', 'M16 14.5C16.8 16 19 16 19.5 14.2'],
  },
  mc: {
    paths: ['M4.5 17.5V6.5L9 13L13.5 6.5V17.5', 'M19.8 9C18.5 7.2 15.8 7.8 15.8 12C15.8 16.2 18.5 16.8 19.8 15'],
  },

  // Aspects
  conjunction: {
    paths: ['M9.5 11.5A3.6 3.6 0 1 0 9.5 18.7A3.6 3.6 0 1 0 9.5 11.5', 'M12.2 12.2L18.5 5.8'],
  },
  opposition: {
    paths: [
      'M7.5 13.8A2.8 2.8 0 1 0 7.5 19.4A2.8 2.8 0 1 0 7.5 13.8',
      'M16.5 4.6A2.8 2.8 0 1 0 16.5 10.2A2.8 2.8 0 1 0 16.5 4.6',
      'M9.6 14.4L14.4 9.6',
    ],
  },
  trine: {
    paths: ['M12 5.2L19 18H5Z'],
  },
  square: {
    paths: ['M6 6H18V18H6Z'],
  },
  sextile: {
    paths: ['M12 5V19', 'M6 8.5L18 15.5', 'M18 8.5L6 15.5'],
  },
  quincunx: {
    paths: ['M5 10H19', 'M12 10L6.5 17.5', 'M12 10L17.5 17.5'],
  },
  semisextile: {
    paths: ['M5 15H19', 'M12 15L6.5 7.5', 'M12 15L17.5 7.5'],
  },
};

export function getZodiacGlyphKey(signIndex: number): ZodiacGlyphKey {
  const idx = ((signIndex % 12) + 12) % 12;
  return ZODIAC_GLYPH_KEYS[idx];
}

export function renderGlyphSvgString(
  key: string,
  cx: number,
  cy: number,
  size: number,
  color: string,
  strokeWidth = 1.9,
): string {
  const def = ASTRO_GLYPHS[key];
  if (!def) return '';
  const scale = size / 24;
  const tx = cx - size / 2;
  const ty = cy - size / 2;
  const paths = def.paths
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" />`,
    )
    .join('');
  const dots = (def.dots ?? [])
    .map((dot) => `<circle cx="${dot.cx}" cy="${dot.cy}" r="${dot.r}" fill="${color}" />`)
    .join('');
  return `<g transform="translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale.toFixed(4)})">${paths}${dots}</g>`;
}
