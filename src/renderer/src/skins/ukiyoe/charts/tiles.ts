// Browser side of the woodblock mosaic: tile patterns built once per paint (Path2D on a 16 px tile canvas).
// Without Path2D or document (tests, recorders) every key resolves to its flat colour.
import type { Ctx2D } from '../../../visuals/mosaic'
import type { Fill, FillFor } from './paintWoodblock'
import {
  FOG_PATTERN,
  lightLines,
  patternOf,
  slotVar,
  type PatternDef,
  type Slot
} from './woodblock'

const TILE = 16
const VIEW = 12

export interface TileColors {
  /** Value of a CSS custom property (from the canvas element). */
  get(name: string): string
}

const FALLBACK = '#8a7e6e'

function pattern(
  ctx: Ctx2D,
  def: PatternDef,
  base: string,
  line: string,
  alpha: number
): CanvasPattern | null {
  const real = ctx as unknown as CanvasRenderingContext2D
  if (
    typeof real.createPattern !== 'function' ||
    typeof document === 'undefined' ||
    typeof Path2D === 'undefined'
  )
    return null
  const tile = document.createElement('canvas')
  tile.width = TILE
  tile.height = TILE
  const t = tile.getContext('2d')
  if (!t) return null
  t.fillStyle = base
  t.fillRect(0, 0, TILE, TILE)
  t.scale(TILE / VIEW, TILE / VIEW)
  t.globalAlpha = alpha
  t.strokeStyle = line
  t.fillStyle = line
  t.lineWidth = 1.1
  if (def.stroke) t.stroke(new Path2D(def.stroke))
  if (def.fill) t.fill(new Path2D(def.fill))
  return real.createPattern(tile, 'repeat')
}

/** The fill lookup of one paint: slot patterns on goal colours, fog on the inset paper, ink and vermilion overlays. */
export function makeFillFor(ctx: Ctx2D, css: TileColors): FillFor {
  const c = (name: string): string => css.get(name) || FALLBACK
  const ink = c('--sumi')
  const light = c('--washi-window')
  const cache = new Map<string, Fill>()
  return (key: Slot | 'fog' | 'ink' | 'mark'): Fill => {
    if (key === 'ink') return ink
    if (key === 'mark') return c('--shu')
    const id = String(key)
    const hit = cache.get(id)
    if (hit) return hit
    let fill: Fill
    if (key === 'fog') {
      const base = c('--washi-inset')
      fill = pattern(ctx, FOG_PATTERN, base, c('--ink-soft'), 0.45) ?? base
    } else {
      const base = c(slotVar(key))
      fill =
        pattern(
          ctx,
          patternOf(key),
          base,
          lightLines(key) ? light : ink,
          lightLines(key) ? 0.55 : 0.42
        ) ?? base
    }
    cache.set(id, fill)
    return fill
  }
}
