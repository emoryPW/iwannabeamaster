// The album-page mosaic painter on a recording context: bounded calls, positions, overlays, shapes.
import { describe, expect, it } from 'vitest'
import { squareCell } from '@core/progress'
import type { MosaicBranchView } from '@shared/views'
import {
  MOSAIC_CELL,
  MOSAIC_SIDE,
  MOSAIC_SIZE,
  MOSAIC_TOTAL,
  makeFillFor,
  mosaicGrid,
  paintAlbum,
  type AlbumCtx
} from './paintAlbum'
import { cellSlot, shapeOf, SHAPES, shapePath, slotVar } from './stickers'

const branches: MosaicBranchView[] = [
  { id: 'a', title: 'A', color: '#e69f00', index: 0, hours: 3 },
  { id: 'b', title: 'B', color: '#56b4e9', index: 1, hours: 2 }
]
const css = (f: unknown): string => (typeof f === 'string' ? f : '')
interface Rect {
  fill: string
  x: number
  y: number
  w: number
  h: number
}
function record(args: Parameters<typeof paintAlbum>[1]): {
  rects: Rect[]
  fills: string[]
  moves: number
  calls: number
} {
  const rects: Rect[] = []
  const fills: string[] = []
  let moves = 0
  const ctx: AlbumCtx = {
    fillStyle: '',
    fillRect(x, y, w, h) {
      rects.push({ fill: css(this.fillStyle), x, y, w, h })
    },
    beginPath() {},
    moveTo() {
      moves++
    },
    lineTo() {},
    arc() {},
    closePath() {},
    fill() {
      fills.push(css(this.fillStyle))
    }
  }
  const calls = paintAlbum(ctx, args, (k) => `fill:${String(k)}`)
  return { rects, fills, moves, calls }
}

describe('paintAlbum', () => {
  it('paints the page first, then empty slots, then one fill per sticker colour', () => {
    const cells = [
      { branch: -1, fraction: 1 },
      { branch: 0, fraction: 1 },
      { branch: 1, fraction: 1 },
      { branch: 1, fraction: 1 }
    ]
    const { rects, fills, moves } = record({ cells, branches, level: 0, order: 'square' })
    expect(rects[0]).toEqual({ fill: 'fill:page', x: 0, y: 0, w: MOSAIC_SIZE, h: MOSAIC_SIZE })
    expect(fills[0]).toBe('fill:slot')
    expect(fills.slice(1).sort()).toEqual(['fill:0', 'fill:1', 'fill:baseline'])
    expect(moves).toBe(MOSAIC_TOTAL)
  })
  it('the next hour is marked and the level square outlined in ink', () => {
    const { rects } = record({
      cells: [{ branch: 0, fraction: 1 }],
      branches,
      level: 3,
      order: 'rows'
    })
    expect(rects.some((r) => r.fill === 'fill:ink' && r.w === 3 * MOSAIC_CELL)).toBe(true)
    expect(rects[rects.length - 1]).toEqual({
      fill: 'fill:mark',
      x: MOSAIC_CELL,
      y: 0,
      w: MOSAIC_CELL,
      h: MOSAIC_CELL
    })
  })
  it('calls stay bounded for a full album (a few per colour, never per cell)', () => {
    const cells = Array.from({ length: MOSAIC_TOTAL }, (_, i) => ({
      branch: i < 5000 ? 0 : 1,
      fraction: 1
    }))
    const { calls } = record({ cells, branches, level: 100, order: 'rows' })
    expect(calls).toBeLessThan(20)
  })
  it('the highlight outlines only the region of one slot', () => {
    const cells = [
      { branch: 0, fraction: 1 },
      { branch: 1, fraction: 1 }
    ]
    const on = record({ cells, branches, level: 0, order: 'rows', highlight: 0 })
    const off = record({ cells, branches, level: 0, order: 'rows' })
    expect(on.calls - off.calls).toBe(4)
  })
  it('the grid places the first hours on the square and marks dangling branches modulo 8', () => {
    const grid = mosaicGrid({
      cells: [{ branch: 9, fraction: 1 }],
      branches,
      level: 0,
      order: 'square'
    })
    const p = squareCell(0)
    expect(grid[p.y * MOSAIC_SIDE + p.x]).toBe(1)
    expect(grid.filter((c) => c !== -2)).toHaveLength(1)
    expect(cellSlot({ branch: 9 }, branches)).toBe(1)
  })
  it('there are eight distinct shapes and each slot has a colour variable', () => {
    expect(new Set(SHAPES.map((s) => shapePath(s, 0, 0, 1))).size).toBe(8)
    expect(shapeOf('baseline')).not.toBe(SHAPES[0])
    expect(slotVar(0)).toBe('--goal-1')
    expect(slotVar(7)).toBe('--goal-8')
    expect(slotVar('baseline')).toBe('--line-strong')
  })
  it('the fill lookup reads custom properties and falls back when one is empty', () => {
    const f = makeFillFor((n) => (n === '--goal-2' ? '#abc' : ''))
    expect(f(1)).toBe('#abc')
    expect(f('mark')).toMatch(/^#/)
  })
})
