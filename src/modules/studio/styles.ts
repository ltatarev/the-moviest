import { colors } from './theme';
import type { FieldDef } from './types';

/**
 * Card styles. "classic" is the original look of each template and stays the
 * default, so saved drafts and post files render as before. The other styles
 * take their colours from the Moviest app (`Moviest/src/theme/theme.ts`) and
 * its App Store screenshots.
 *
 * Exports go through modern-screenshot, so a style uses only gradients,
 * plain fills and `filter: blur` on images. It never uses `backdrop-filter`.
 */

export const CARD_STYLE_IDS = [
  'classic',
  'aurora',
  'glass',
  'pop',
  'wall',
  'plus',
] as const;

export type CardStyleId = (typeof CARD_STYLE_IDS)[number];

export type Skin = {
  id: CardStyleId;
  label: string;
  /** The solid colour under everything. Also the gap in a highlight ring. */
  ground: string;
  /** `r, g, b` of the colour that poster fades and scrims fall to. */
  scrim: string;
  /** CSS background layers over `ground`. Null draws `ground` alone. */
  wash: string | null;
  text: string;
  textSecondary: string;
  textTertiary: string;
  textQuote: string;
  /** Very large background numerals. */
  ghost: string;
  /** The `*accent*` word and the current item. */
  accent: string;
  /** The main action and the "New" tag. */
  action: { fill: string; text: string };
  pill: { fill: string; text: string; border: string };
  /** A surface for rows and panels. Null means the style has none. */
  panel: { fill: string; border: string } | null;
  /** A thin rule between the header and the content. */
  rule: string;
  grain: { opacity: number; blend: 'overlay' | 'multiply' | 'soft-light' };
  /** Shadow under a large poster. */
  posterShadow: string;
};

const INK = '#0E0A16';

export const SKINS: Record<CardStyleId, Skin> = {
  classic: {
    id: 'classic',
    label: 'Classic',
    ground: colors.ground,
    scrim: '11, 7, 22',
    wash: null,
    text: colors.text,
    textSecondary: colors.textSecondary,
    textTertiary: colors.textTertiary,
    textQuote: colors.textQuote,
    ghost: 'rgba(243, 238, 248, 0.12)',
    accent: colors.coral,
    action: { fill: colors.coral, text: '#FFFFFF' },
    pill: {
      fill: colors.pillFill,
      text: colors.pillText,
      border: 'rgba(255, 255, 255, 0.12)',
    },
    panel: null,
    rule: 'rgba(255, 255, 255, 0.14)',
    grain: { opacity: 0.16, blend: 'overlay' },
    posterShadow: '0 36px 80px rgba(0, 0, 0, 0.55)',
  },

  /** The App Store screenshots: ink, an indigo glow and a coral glow at the top. */
  aurora: {
    id: 'aurora',
    label: 'Aurora (App Store screenshots)',
    ground: INK,
    scrim: '14, 10, 22',
    wash: [
      'radial-gradient(55% 34% at 96% 0%, rgba(244, 83, 110, 0.62) 0%, rgba(244, 83, 110, 0.18) 50%, rgba(244, 83, 110, 0) 100%)',
      'radial-gradient(62% 38% at 0% 0%, rgba(124, 92, 255, 0.7) 0%, rgba(124, 92, 255, 0.2) 52%, rgba(124, 92, 255, 0) 100%)',
      'linear-gradient(180deg, #2A1B45 0%, #160F26 42%, #0E0A16 70%)',
    ].join(', '),
    text: '#FFFFFF',
    textSecondary: '#C3B6E4',
    textTertiary: '#9C93B8',
    textQuote: '#E4DCEF',
    ghost: 'rgba(255, 255, 255, 0.1)',
    accent: '#FF8FA3',
    action: { fill: '#F4536E', text: '#FFFFFF' },
    pill: {
      fill: 'rgba(255, 255, 255, 0.1)',
      text: '#FFFFFF',
      border: 'rgba(255, 255, 255, 0.16)',
    },
    panel: {
      fill: 'rgba(255, 255, 255, 0.06)',
      border: 'rgba(255, 255, 255, 0.1)',
    },
    rule: 'rgba(255, 255, 255, 0.14)',
    grain: { opacity: 0.14, blend: 'overlay' },
    posterShadow: '0 36px 80px rgba(0, 0, 0, 0.55)',
  },

  /** The app icon: indigo into plum into magenta, with frosted glass on top. */
  glass: {
    id: 'glass',
    label: 'Icon glass (app icon gradient)',
    ground: '#2C1F52',
    scrim: '30, 20, 58',
    wash: [
      'radial-gradient(70% 50% at 8% 4%, rgba(124, 92, 255, 0.85) 0%, rgba(124, 92, 255, 0) 100%)',
      'radial-gradient(75% 55% at 100% 100%, rgba(193, 59, 176, 0.75) 0%, rgba(193, 59, 176, 0) 100%)',
      'linear-gradient(155deg, #4A35A8 0%, #2E2160 40%, #2A1B45 62%, #5A2468 100%)',
    ].join(', '),
    text: '#FFFFFF',
    textSecondary: '#DCD0F7',
    textTertiary: '#B4A6DA',
    textQuote: '#F1EBFB',
    ghost: 'rgba(255, 255, 255, 0.12)',
    accent: '#FF8FA3',
    action: { fill: '#F4536E', text: '#FFFFFF' },
    pill: {
      fill: 'rgba(255, 255, 255, 0.14)',
      text: '#FFFFFF',
      border: 'rgba(255, 255, 255, 0.22)',
    },
    panel: {
      fill: 'rgba(255, 255, 255, 0.1)',
      border: 'rgba(255, 255, 255, 0.16)',
    },
    rule: 'rgba(255, 255, 255, 0.2)',
    grain: { opacity: 0.12, blend: 'overlay' },
    posterShadow: '0 30px 70px rgba(20, 8, 40, 0.55)',
  },

  /** Loud and young: coral into magenta into iris, for short-video feeds. */
  pop: {
    id: 'pop',
    label: 'Coral pop (loud gradient)',
    ground: '#C13BB0',
    scrim: '40, 10, 48',
    wash: [
      'radial-gradient(60% 40% at 0% 0%, rgba(255, 143, 163, 0.75) 0%, rgba(255, 143, 163, 0) 100%)',
      'radial-gradient(70% 45% at 100% 100%, rgba(80, 52, 220, 0.9) 0%, rgba(80, 52, 220, 0) 100%)',
      'linear-gradient(160deg, #F4536E 0%, #E0457F 26%, #C13BB0 56%, #7C5CFF 100%)',
    ].join(', '),
    text: '#FFFFFF',
    textSecondary: '#FFE6F1',
    textTertiary: '#FFD3E6',
    textQuote: '#FFFFFF',
    ghost: 'rgba(255, 255, 255, 0.18)',
    accent: INK,
    action: { fill: INK, text: '#FFFFFF' },
    pill: {
      fill: 'rgba(14, 10, 22, 0.78)',
      text: '#FFFFFF',
      border: 'rgba(255, 255, 255, 0.14)',
    },
    panel: {
      fill: 'rgba(14, 10, 22, 0.34)',
      border: 'rgba(255, 255, 255, 0.18)',
    },
    rule: 'rgba(255, 255, 255, 0.35)',
    grain: { opacity: 0.18, blend: 'soft-light' },
    posterShadow: '0 30px 70px rgba(40, 6, 40, 0.45)',
  },

  /** The App Store headers: a tilted poster mosaic under a purple wash. */
  wall: {
    id: 'wall',
    label: 'Poster wall (App Store headers)',
    ground: INK,
    scrim: '14, 10, 22',
    wash: null,
    text: '#FFFFFF',
    textSecondary: '#C3B6E4',
    textTertiary: '#9C93B8',
    textQuote: '#E4DCEF',
    ghost: 'rgba(255, 255, 255, 0.1)',
    accent: '#FF8FA3',
    action: { fill: '#F4536E', text: '#FFFFFF' },
    pill: {
      fill: 'rgba(255, 255, 255, 0.1)',
      text: '#FFFFFF',
      border: 'rgba(255, 255, 255, 0.16)',
    },
    panel: {
      fill: 'rgba(14, 10, 22, 0.72)',
      border: 'rgba(255, 255, 255, 0.12)',
    },
    rule: 'rgba(255, 255, 255, 0.14)',
    grain: { opacity: 0.16, blend: 'overlay' },
    posterShadow: '0 36px 80px rgba(0, 0, 0, 0.6)',
  },

  /** The app's Plus card: deep indigo with gold. For "best of" posts. */
  plus: {
    id: 'plus',
    label: 'Midnight Plus (indigo and gold)',
    ground: '#1C1530',
    scrim: '18, 13, 32',
    wash: [
      'radial-gradient(70% 36% at 50% 0%, rgba(246, 198, 107, 0.16) 0%, rgba(246, 198, 107, 0) 100%)',
      'linear-gradient(180deg, #31255E 0%, #1C1530 55%, #120D20 100%)',
    ].join(', '),
    text: '#FFFFFF',
    textSecondary: '#C9BEE6',
    textTertiary: '#9C93B8',
    textQuote: '#EDE6F7',
    ghost: 'rgba(246, 198, 107, 0.14)',
    accent: '#F6C66B',
    action: { fill: '#F6C66B', text: INK },
    pill: {
      fill: 'rgba(246, 198, 107, 0.1)',
      text: '#F6C66B',
      border: 'rgba(246, 198, 107, 0.38)',
    },
    panel: {
      fill: 'rgba(246, 198, 107, 0.06)',
      border: 'rgba(246, 198, 107, 0.22)',
    },
    rule: 'rgba(246, 198, 107, 0.3)',
    grain: { opacity: 0.12, blend: 'overlay' },
    posterShadow: '0 36px 80px rgba(0, 0, 0, 0.55)',
  },
};

export function getSkin(id: unknown): Skin {
  return SKINS[id as CardStyleId] ?? SKINS.classic;
}

/** The "Style" select for a template that offers the given styles. */
export function styleField<I>(
  ids: readonly CardStyleId[] = CARD_STYLE_IDS,
): FieldDef<I> {
  return {
    kind: 'select',
    label: 'Style',
    help: 'Classic is the original look. The others follow the Moviest app.',
    options: ids.map((id) => ({ value: id, label: SKINS[id].label })),
  };
}
