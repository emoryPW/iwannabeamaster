// Grain engine for pixel skins (DS 2.2, 2.3).
// Pure: no react, no node, no clock, no side effects.

export interface GrainInput {
  /** window.devicePixelRatio (the OS display scale: 1, 1.25, 1.5, 2 ...). */
  dpr: number
  /** The UI scale preference (0.8 ... 2.0, presets 80 90 100 110 125 150 175 200 %). */
  uiScale: number
}

export interface GrainResult {
  /** Integer pixel tier: device pixels per font pixel. */
  m: number
  /** The CSS `--ui-scale` value: `m / R` so rem, --px and --tpx all become whole device pixels. */
  uiScaleCss: number
  /** How big the pixel text is compared with what the system and the preset ask for. 1.00 = exact. */
  fidelity: number
}

/**
 * Compute the integer pixel tier from the display scale and the UI scale preference.
 *
 * `m = clamp(round(S * R), 1, 4)`, `--ui-scale = m / R`, `fidelity = m / (S * R)`.
 * Math.round rounds .5 up (the spec says so explicitly).
 */
export function grainFor({ dpr, uiScale }: GrainInput): GrainResult {
  const R = dpr
  const S = uiScale
  const raw = Math.round(S * R)
  const m = Math.max(1, Math.min(4, raw))
  const uiScaleCss = m / R
  const fidelity = m / (S * R)
  return { m, uiScaleCss, fidelity }
}

/**
 * Settings shows a hint when the pixel text is drawn smaller than the system asks.
 * True when fidelity < 0.9 (text is 10%+ smaller than the OS intent).
 */
export function needsReadableHint(fidelity: number): boolean {
  return fidelity < 0.9
}

export type Tier = 'full' | 'medium' | 'compact' | 'tight'

export interface TierResult {
  tier: Tier
  /** True when the viewport is under 280 art-px high (one-row HUD, smaller bar). */
  short: boolean
}

/**
 * Layout tier from the art-pixel width of the viewport (DS 2.3).
 * The tier depends on width only; `short` is a separate flag for < 280 art-px high.
 *
 * Art-pixel width = `innerWidth * R / (2 * m)` (computed by the caller from the CSS-pixel
 * dimensions and the grain result).
 *
 * Thresholds: 576 full, 440 medium, 300 compact, below tight.
 */
export function tierFor(artPxWide: number, artPxHigh: number): TierResult {
  const short = artPxHigh < 280
  let tier: Tier
  if (artPxWide >= 576) tier = 'full'
  else if (artPxWide >= 440) tier = 'medium'
  else if (artPxWide >= 300) tier = 'compact'
  else tier = 'tight'
  return { tier, short }
}
