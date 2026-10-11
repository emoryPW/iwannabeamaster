// One gear slot of the character sheet: 28 x 28 art px, glyph 16 x 16, the slot word, and the next
// tier's gear as a 10 x 10 dither silhouette in the top right corner (scr/mastery 1.1).
import { PixelSprite } from '../../_kit/PixelSprite'
import type { RampId } from '../../_kit/palette'
import { silhouette, type Grid } from '../../_kit/sprite'
import { GEAR, type GearSlot as Slot, type HeroTier } from '../sprites/hero'

export const SLOT_SIZE = 28
export const NEXT_SIZE = 10
export const RAMPS: readonly RampId[] = ['t1', 't2', 't3', 't4']

/** Replace the opaque cells on a 2 x 2 checker with `ink`; transparent cells stay clear. */
export function dither(g: Grid, ink: string): Grid {
  return g.map((row, y) =>
    [...row]
      .map((c, x) => (c !== '.' && (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 1 ? ink : c))
      .join('')
  )
}

/** The archived look: every other 2 x 2 block of the sprite's own pixels in ink, nothing outside it. */
export const archivedGrid = (g: Grid): Grid => dither(g, 'K')

/** A slate silhouette of `g` with the checker of ink. */
export const ghostGrid = (g: Grid): Grid => dither(silhouette(g, 'Z'), 'I')

/** Nearest-sample a 16 x 16 glyph to `n` x `n`, as a ghost silhouette. */
export function nextGlyph(g: Grid, n = NEXT_SIZE): Grid {
  const h = g.length
  const w = g[0]?.length ?? 0
  const small: string[] = []
  for (let y = 0; y < n; y++) {
    let row = ''
    for (let x = 0; x < n; x++) {
      row += g[Math.floor(((y + 0.5) * h) / n)]?.[Math.floor(((x + 0.5) * w) / n)] ?? '.'
    }
    small.push(row)
  }
  return ghostGrid(small)
}

export interface GearSlotProps {
  slot: Slot
  tier: HeroTier
  /** The next outfit tier, or null at the last one. */
  next: 1 | 2 | 3 | null
  showNext: boolean
  /** Pre-translated aria-label of the slot. */
  label: string
  /** Draw the glyph as a ghost silhouette (no hero). */
  ghost?: boolean
}

/** The visible slot word: the part of the label before its first colon. */
export function slotWord(label: string): string {
  const i = label.search(/[:：]/)
  return (i > 0 ? label.slice(0, i) : label).trim()
}

export function GearSlot({
  slot,
  tier,
  next,
  showNext,
  label,
  ghost = false
}: GearSlotProps): React.JSX.Element {
  return (
    <div className="pq-gear-slot" data-testid={`sheet-gear-${slot}`} role="img" aria-label={label}>
      <PixelSprite
        grid={ghost ? ghostGrid(GEAR[tier][slot]) : GEAR[tier][slot]}
        ramp={RAMPS[tier]}
        className="pq-gear-glyph"
      />
      {showNext && next !== null ? (
        <PixelSprite
          grid={nextGlyph(GEAR[next][slot])}
          className="pq-gear-next"
          data-testid={`gear-next-${slot}`}
        />
      ) : null}
      <span className="pq-gear-word" aria-hidden="true">
        {slotWord(label)}
      </span>
    </div>
  )
}
