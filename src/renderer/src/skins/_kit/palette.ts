// Sprite palette: the 16 pixel colours and tier ramps (Appendix C of IMPLEMENTATION.md).
// Single source for letter-to-colour mapping; P/tokens.css declares the same values as --pq-*.

/** Sprite colour letter to hex. `.` is transparent (not in the map). */
export const SPRITE_PALETTE: Readonly<Record<string, string>> = {
  K: '#1A1C2C', // void
  N: '#29366F', // navy
  S: '#94B0C2', // silver
  Y: '#FFCD75', // yellow
  C: '#73EFF7', // cyan
  O: '#EF7D57', // orange
  R: '#B13E53', // red
  L: '#A7F070', // lime
  G: '#38B764', // green
  B: '#3B5DC9', // blue
  P: '#5D275D', // plum
  Z: '#566C86', // slate
  I: '#333C57', // ink-blue
  U: '#41A6F6', // sky
  E: '#257179', // teal
  W: '#F4F4F4' // white
} as const

/**
 * Cosmetic role letters (face, hair, one accessory gem). Not Appendix C colours: each maps to a
 * scoped `--pq-face-*`, `--pq-hair-*` or `--pq-acc-*` variable so a character look recolours only
 * itself. The hex values are the defaults declared in pixel/tokens.css (warm skin, side hair).
 */
export const COSMETIC_PALETTE: Readonly<Record<string, string>> = {
  F: '#E0A878', // face skin
  H: '#F2C8A0', // face light
  D: '#B97A55', // face shade
  M: '#B4574B', // lip
  Q: '#D9806A', // blush
  T: '#5A3A2A', // iris
  x: '#3B2A22', // hair base
  V: '#241913', // hair shade (also the brow)
  J: '#5A4234', // hair light
  A: '#B07CE8' // amethyst
} as const

/** CSS custom property name of each cosmetic role letter. */
export const COSMETIC_VAR: Readonly<Record<string, string>> = {
  F: '--pq-face-skin',
  H: '--pq-face-light',
  D: '--pq-face-shade',
  M: '--pq-face-lip',
  Q: '--pq-face-blush',
  T: '--pq-face-iris',
  x: '--pq-hair-base',
  V: '--pq-hair-shade',
  J: '--pq-hair-light',
  A: '--pq-acc-amethyst'
} as const

/** The cosmetic role letters. */
export const COSMETIC_LETTERS: readonly string[] = Object.keys(COSMETIC_PALETTE)

/** CSS custom property name for each sprite letter. */
export const SPRITE_VAR: Readonly<Record<string, string>> = {
  K: '--pq-void',
  N: '--pq-navy',
  S: '--pq-silver',
  Y: '--pq-yellow',
  C: '--pq-cyan',
  O: '--pq-orange',
  R: '--pq-red',
  L: '--pq-lime',
  G: '--pq-green',
  B: '--pq-blue',
  P: '--pq-plum',
  Z: '--pq-slate',
  I: '--pq-ink-blue',
  U: '--pq-sky',
  E: '--pq-teal',
  W: '--pq-white',
  ...COSMETIC_VAR
} as const

/** Valid palette letters (the keys of SPRITE_PALETTE). */
export const PALETTE_LETTERS = Object.keys(SPRITE_PALETTE)

export interface TierRamp {
  readonly h: string // highlight
  readonly l: string // light
  readonly b: string // base
  readonly s: string // shade
}

/** Tier ramps: T1 bronze, T2 silver, T3 gold, T4 red-gold. */
export const TIER_RAMPS: readonly [TierRamp, TierRamp, TierRamp, TierRamp] = [
  { h: '#FFB38A', l: '#EF7D57', b: '#B13E53', s: '#5D275D' },
  { h: '#FFFFFF', l: '#D3E1EA', b: '#94B0C2', s: '#566C86' },
  { h: '#FFEBB5', l: '#FFCD75', b: '#EF7D57', s: '#B13E53' },
  { h: '#FFF6D8', l: '#FFD98A', b: '#FFB84D', s: '#B13E53' }
] as const

/** UI ramp (white icons). */
export const UI_RAMP: TierRamp = { h: '#FFFFFF', l: '#D3E1EA', b: '#94B0C2', s: '#566C86' }

/** Done ramp (green). */
export const DONE_RAMP: TierRamp = { h: '#D8FFB0', l: '#A7F070', b: '#38B764', s: '#257179' }

/** CSS variable names for ramp tones by tier index (0-based). */
export const TIER_RAMP_VARS: readonly (readonly string[])[] = [
  ['--pq-t1-hi', '--pq-t1-lt', '--pq-t1-base', '--pq-t1-shade'],
  ['--pq-t2-hi', '--pq-t2-lt', '--pq-t2-base', '--pq-t2-shade'],
  ['--pq-t3-hi', '--pq-t3-lt', '--pq-t3-base', '--pq-t3-shade'],
  ['--pq-t4-hi', '--pq-t4-lt', '--pq-t4-base', '--pq-t4-shade']
] as const

/** CSS variable names for the UI ramp (white icons). */
export const UI_RAMP_VARS: readonly string[] = [
  '--pq-ui-hi',
  '--pq-ui-lt',
  '--pq-ui-base',
  '--pq-ui-shade'
] as const

/** CSS variable names for the done/green ramp. */
export const DONE_RAMP_VARS: readonly string[] = [
  '--pq-green-hi',
  '--pq-green-lt',
  '--pq-green-base',
  '--pq-green-shade'
] as const

/** Ramp letter to CSS variable suffix, for sprites using ramp letters h/l/b/s. */
export const RAMP_TONE_VAR: Readonly<Record<string, string>> = {
  h: '-hi',
  l: '-lt',
  b: '-base',
  s: '-shade'
} as const

/** All valid ramp letters. */
export const RAMP_LETTERS: readonly string[] = ['h', 'l', 'b', 's'] as const

/** All valid sprite letters: the 16 fixed colours, the 10 cosmetic roles and the 4 ramp letters. */
export const SPRITE_LETTERS = [...PALETTE_LETTERS, ...COSMETIC_LETTERS, ...RAMP_LETTERS] as const

/** Valid ramp identifiers for PixelSprite. */
export type RampId = 't1' | 't2' | 't3' | 't4' | 'ui' | 'done'

/** Map a ramp id to its CSS variable prefix. */
export const RAMP_PREFIX: Readonly<Record<RampId, string>> = {
  t1: '--pq-t1',
  t2: '--pq-t2',
  t3: '--pq-t3',
  t4: '--pq-t4',
  ui: '--pq-ui',
  done: '--pq-green'
} as const

/** Material ladder colours (MaterialBadge art), by token suffix: `--pq-m-<key>` in pixel/tokens.css. The art baker
 * (scripts/gen-pixel-materials.mjs) asserts every baked pixel is one of these. */
export const MATERIAL_PALETTE: Readonly<Record<string, string>> = {
  'ag-1': '#566C86',
  'ag-2': '#94B0C2',
  'ag-3': '#CFDBE6',
  'ag-4': '#F4F4F4',
  'au-1': '#8C4A1A',
  'au-2': '#D98A2B',
  'au-3': '#FFCD75',
  'au-4': '#FFF2B8',
  'di-1': '#3A7FB5',
  'di-2': '#41A6F6',
  'di-3': '#73EFF7',
  'di-4': '#C8FBFF',
  'di-5': '#F4F4F4',
  'ob-1': '#0B0B14',
  'ob-2': '#171A2B',
  'ob-3': '#262B44',
  'ob-4': '#3A4062',
  'ob-c1': '#7A2F5A',
  'ob-c2': '#B13E53',
  'ob-c3': '#EF7D57',
  'ob-c4': '#FFCD75',
  'am-1': '#2A1250',
  'am-2': '#4B2290',
  'am-3': '#7A45D6',
  'am-4': '#A678F0',
  'am-5': '#CDB2FF',
  'am-6': '#F1E8FF',
  'st-1': '#0D1033',
  'st-2': '#1F2A6B',
  'st-3': '#3B5DC9',
  'st-4': '#8FB4FF',
  'st-5': '#FFF2B8',
  'st-6': '#FFFFFF',
  'ms-1': '#3D0F1E',
  'ms-2': '#7A1A2E',
  'ms-3': '#B13E53',
  'ms-4': '#D98A2B',
  'ms-5': '#FFCD75',
  'ms-6': '#FFF2B8',
  'gm-1': '#2A0A14',
  'gm-2': '#8E1B34',
  'gm-3': '#E0475E',
  'gm-4': '#FFB347',
  'gm-5': '#FFE08A',
  'gm-6': '#FFFBE8',
  'lg-1': '#2B0A05',
  'lg-2': '#7C1F0B',
  'lg-3': '#D9481F',
  'lg-4': '#FF8A3D',
  'lg-5': '#FFD166',
  'lg-6': '#FFF6D6',
  'my-1': '#052523',
  'my-2': '#0D544F',
  'my-3': '#1F9C86',
  'my-4': '#6FE3C2',
  'my-5': '#D8FFF1',
  'my-6': '#FFCD75',
  'et-1': '#120D2E',
  'et-2': '#3B5DC9',
  'et-3': '#73EFF7',
  'et-4': '#A678F0',
  'et-5': '#FF8FC8',
  'et-6': '#FFCD75',
  'et-7': '#FFFFFF'
} as const
