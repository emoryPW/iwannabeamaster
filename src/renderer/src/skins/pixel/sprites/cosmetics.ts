// Character look art contract: eye frames, the natural tone tables and the scoped CSS variables.
// Skin, iris and hair colours live only in `--pq-face-*` and `--pq-hair-*`; the grids carry roles
// (F skin, H light, D shade, M lip, Q blush, T iris, x/J/V hair), so a look never recolours armour.
import type { CSSProperties } from 'react'
import {
  DEFAULT_COSMETICS,
  isAccessoryId,
  isFaceId,
  isHairId,
  isHeadwearId,
  isSkinId,
  type CosmeticsSelection,
  type FaceId,
  type HairId,
  type SkinId
} from '@shared/cosmetics'

/** Eyes of a still figure: open, or the blink frame (the next UI wave decides when to show it). */
export type EyeFrame = 'open' | 'closed'
export const EYE_FRAMES: readonly EyeFrame[] = ['open', 'closed']
/** True for any value that is not the closed frame, so a missing or odd value draws open eyes. */
export const eyesOf = (eyes: EyeFrame | undefined): EyeFrame =>
  eyes === 'closed' ? 'closed' : 'open'

interface SkinTone {
  skin: string
  light: string
  shade: string
  lip: string
  blush: string
}
export const SKIN_TONES: Readonly<Record<SkinId, SkinTone>> = {
  warm: { skin: '#E0A878', light: '#F2C8A0', shade: '#B97A55', lip: '#B4574B', blush: '#D9806A' },
  light: { skin: '#F3CDB0', light: '#FCE6D2', shade: '#D49E80', lip: '#C9695F', blush: '#EBA08E' },
  deep: { skin: '#8C5A3C', light: '#A87250', shade: '#5E3523', lip: '#7A3A33', blush: '#A5574A' }
}

interface HairTone {
  base: string
  shade: string
  light: string
}
export const HAIR_TONES: Readonly<Record<HairId, HairTone>> = {
  side: { base: '#3B2A22', shade: '#241913', light: '#5A4234' },
  short: { base: '#2A2320', shade: '#171211', light: '#44382F' },
  curly: { base: '#4A2F22', shade: '#2D1B14', light: '#6B4833' },
  tied: { base: '#5B3A26', shade: '#38221A', light: '#835A3C' }
}

/** Iris colour per face, all natural and dark enough to read against the eye white. */
export const IRIS_TONES: Readonly<Record<FaceId, string>> = {
  soft: '#5A3A2A',
  bright: '#2E7D8C',
  calm: '#3F5F7A',
  focused: '#3A2A22',
  playful: '#3E7C4F',
  masked: '#2B2B3C'
}

/**
 * CSS custom properties of a look. The caller sets them on the portrait or scene container; they
 * change only the face, hair and iris roles, never the gold, cloth and armour colours.
 */
export function cosmeticVars(input: CosmeticsSelection): CSSProperties {
  const look = normalizeLook(input)
  const s = SKIN_TONES[look.skin]
  const h = HAIR_TONES[look.hair]
  return {
    '--pq-face-skin': s.skin,
    '--pq-face-light': s.light,
    '--pq-face-shade': s.shade,
    '--pq-face-lip': s.lip,
    '--pq-face-blush': s.blush,
    '--pq-face-iris': IRIS_TONES[look.face],
    '--pq-hair-base': h.base,
    '--pq-hair-shade': h.shade,
    '--pq-hair-light': h.light
  } as CSSProperties
}

/**
 * A drawable selection from any input: unknown or missing face, hair and skin fall back to the
 * defaults and an unknown accessory is `none`, a missing or unknown headwear is `rank`. Pure id guards, no credits: costs gate nothing here
 * (the art preview shows every accessory), the caller decides what is unlocked.
 */
export function normalizeLook(
  look: { readonly [K in keyof CosmeticsSelection]?: unknown } | null | undefined
): CosmeticsSelection {
  const l = look ?? {}
  return {
    face: isFaceId(l.face) ? l.face : DEFAULT_COSMETICS.face,
    hair: isHairId(l.hair) ? l.hair : DEFAULT_COSMETICS.hair,
    skin: isSkinId(l.skin) ? l.skin : DEFAULT_COSMETICS.skin,
    accessory: isAccessoryId(l.accessory) ? l.accessory : 'none',
    // the rank crown or helm is worn unless the look explicitly takes it off
    headwear: isHeadwearId(l.headwear) ? l.headwear : 'rank'
  }
}

/** Cache key of a drawn look: every choice that can change a grid, in a bounded id space. */
export function lookKey(
  rank: number | null,
  look: CosmeticsSelection,
  eyes: EyeFrame | undefined
): string {
  look = normalizeLook(look)
  return [
    rank ?? 'x',
    look.face,
    look.hair,
    look.skin,
    look.accessory,
    look.headwear,
    eyesOf(eyes)
  ].join('|')
}

/** True when the look wears its rank helm, cap, crown or halo (the default). */
export const wearsHead = (look: CosmeticsSelection): boolean => look.headwear !== 'none'

/** A mutable copy of a grid as a matrix of letters. */
export const toCells = (g: readonly string[]): string[][] => g.map((r) => r.split(''))
export const fromCells = (c: readonly string[][]): string[] => c.map((r) => r.join(''))

export const SKIN_LETTERS = 'FHD'
