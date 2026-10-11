// FOG-01, FOG-02, SKN-07c: the fog map painter, the branch marks and the facade in the pixel skin.
import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { squareCell } from '@core/progress'
import { renderWithCore } from '@renderer/data/testing'
import { MosaicPainter, BranchMark } from '../../parts'
import { mosaicKey } from '../parts/MosaicPainter'
import { SkinProvider } from '../../SkinProvider'
import { SPRITE_PALETTE } from '../../../skins/_kit/palette'
import type { Ctx2D } from '../../../visuals/mosaic'
import { ditherAt } from '../../_kit/dither'
import { FOG_SIZE, FOG_TILE, paintFog } from './paintFog'
import { shapeOf } from '../parts/BranchMark'
import { part as bm } from '../parts/BranchMark'

const COLORS = [
  '#e69f00',
  '#56b4e9',
  '#009e73',
  '#f0e442',
  '#0072b2',
  '#d55e00',
  '#cc79a7',
  '#4a4a4a'
]
const branches = COLORS.map((color, i) => ({
  id: `b${String(i)}`,
  title: `B${String(i)}`,
  color,
  index: i,
  hours: 1
}))
const cellsOf = (n: number): { branch: number; fraction: number }[] =>
  Array.from({ length: n }, (_, i) => ({ branch: i % 2 === 0 ? 1 : 2, fraction: 1 }))

interface Rec {
  ctx: Ctx2D
  rects: { x: number; y: number; w: number; h: number; fill: string }[]
}
function recorder(): Rec {
  const rects: Rec['rects'] = []
  let fill = ''
  const ctx: Ctx2D = {
    get fillStyle() {
      return fill
    },
    set fillStyle(v) {
      fill = String(v)
    },
    fillRect(x, y, w, h) {
      rects.push({ x, y, w, h, fill })
    }
  }
  return { ctx, rects }
}
function pixels(rects: Rec['rects']): string[] {
  const px = new Array<string>(FOG_SIZE * FOG_SIZE).fill('')
  for (const r of rects)
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++) px[y * FOG_SIZE + x] = r.fill
  return px
}

describe('FOG-01 paintFog', () => {
  it('draws a 16 x 16 block plus 17 cells and outlines the level square', () => {
    const { ctx, rects } = recorder()
    paintFog(ctx, { cells: cellsOf(273), branches, level: 16, order: 'square' })
    const px = pixels(rects)
    const fog = [SPRITE_PALETTE.K, SPRITE_PALETTE.I]
    for (let i = 0; i < 273; i++) {
      const { x, y } = squareCell(i)
      const c = px[(y * 2 + 1) * FOG_SIZE + x * 2 + 1]
      expect(fog).not.toContain(c)
    }
    // the outline is white on the 32 x 32 art px square, the next tile (15, 16) is yellow
    expect(px[0]).toBe(SPRITE_PALETTE.W)
    expect(px[31 * FOG_SIZE + 31]).toBe(SPRITE_PALETTE.W)
    expect(px[31 * FOG_SIZE + 10]).toBe(SPRITE_PALETTE.W)
    expect(px[32 * FOG_SIZE + 30]).toBe(SPRITE_PALETTE.Y)
    // layer 16 (x = 16) holds cells 0..16 of the column; (17, 0) is still fog
    expect(fog).toContain(px[0 * FOG_SIZE + 34])
    expect(px[16 * 2 * FOG_SIZE + 33]).not.toBe('')
  })

  it('draws at most 10,000 fillRects for a 10,000-cell world with tiled runs (cells are grouped by branch)', () => {
    const { ctx, rects } = recorder()
    const n = paintFog(
      ctx,
      {
        cells: Array.from({ length: 10000 }, (_, i) => ({
          branch: Math.floor(i / 1250),
          fraction: 1
        })),
        branches,
        level: 100,
        order: 'square'
      },
      (key) => `tile-${String(key)}`
    )
    expect(n).toBe(rects.length)
    expect(n).toBeLessThanOrEqual(10000)
  })

  it('paints single-run worlds and the empty world without exceeding the budget', () => {
    const empty = recorder()
    expect(
      paintFog(empty.ctx, { cells: [], branches, level: 0, order: 'square' })
    ).toBeLessThanOrEqual(10000 + 2)
    const rows = recorder()
    paintFog(rows.ctx, { cells: cellsOf(5), branches, level: 2, order: 'rows' })
    expect(pixels(rows.rects)[1 * FOG_SIZE + 3]).not.toBe('')
  })
})

describe('R4x5 repaint key and fog cost', () => {
  it('changes the key when a colour, branch order or level changes', () => {
    const base = { cells: cellsOf(10), branches, level: 3, order: 'square' as const }
    const k = mosaicKey(base)
    expect(mosaicKey({ ...base })).toBe(k)
    const recolored = branches.map((b, i) => (i === 1 ? { ...b, color: '#ffffff' } : b))
    expect(mosaicKey({ ...base, branches: recolored })).not.toBe(k)
    const swapped = cellsOf(10).map((c, i) => (i === 4 ? { ...c, branch: 3 } : c))
    expect(mosaicKey({ ...base, cells: swapped })).not.toBe(k)
    expect(mosaicKey({ ...base, level: 4 })).not.toBe(k)
    expect(mosaicKey({ ...base, order: 'rows' })).not.toBe(k)
  })

  it('fogs an empty 200 x 200 map in a bounded number of fillRects with a tile fill', () => {
    const { ctx, rects } = recorder()
    const n = paintFog(
      ctx,
      { cells: [], branches, level: 0, order: 'square' },
      (key) => `t-${String(key)}`
    )
    expect(n).toBe(rects.length)
    expect(n).toBeLessThanOrEqual(5)
  })
})

describe('R4x5 tiled fog equals per-dot fog', () => {
  it('FOG_TILE matches ditherAt(0.25) at every position', () => {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) expect(FOG_TILE[y][x]).toBe(ditherAt(0.25, x, y) ? 'I' : 'K')
  })

  it('expanding the tile over the map gives the untiled pixels (empty and partly revealed)', () => {
    const expand = (key: unknown): string => (key === 'fog' ? 'TILE' : `tile-${String(key)}`)
    for (const cells of [[], cellsOf(40)]) {
      const args = { cells, branches, level: 0, order: 'rows' as const }
      const plain = recorder()
      paintFog(plain.ctx, args)
      const tiled = recorder()
      paintFog(tiled.ctx, args, (key) => expand(key))
      const a = pixels(plain.rects)
      const b = pixels(tiled.rects)
      for (let y = 0; y < FOG_SIZE; y++)
        for (let x = 0; x < FOG_SIZE; x++) {
          if (b[y * FOG_SIZE + x] !== 'TILE') continue
          const want = SPRITE_PALETTE[FOG_TILE[y % 4][x % 4]]
          expect(a[y * FOG_SIZE + x]).toBe(want)
        }
    }
  })
})

describe('FOG-02 BranchMark', () => {
  it('gives eight colours eight distinct shapes and none differs', () => {
    const shapes = branches.map((b) => shapeOf(b.index, b.color))
    expect(new Set(shapes).size).toBe(8)
    expect(shapeOf(0, null)).toBe('none')
    const Mark = bm.component
    const html = (color: string | null, index: number): string => {
      const { container, unmount } = renderWithCore(<Mark branch={{ index, title: 'x', color }} />)
      const out = container.querySelector('svg')?.innerHTML ?? ''
      unmount()
      return out.replace(/fill="[^"]*"/g, '')
    }
    const all = new Set([...branches.map((b) => html(b.color, b.index)), html(null, 0)])
    expect(all.size).toBe(9)
  })
})

describe('SKN-07c fog parts through the facade', () => {
  it('renders the map, the legend text as one node and the row mark', () => {
    renderWithCore(
      <SkinProvider skin="pixel">
        <MosaicPainter
          cells={[
            { branch: -1, fraction: 1 },
            { branch: -1, fraction: 1 },
            { branch: 0, fraction: 1 }
          ]}
          branches={[{ id: 'a', title: 'Math', color: '#e69f00', index: 0, hours: 1 }]}
          level={1}
          order="square"
          label="Hour mosaic, 3 hours"
        />
        <BranchMark branch={{ index: 7, title: 'Seven', color: null }} size="row" />
      </SkinProvider>
    )
    expect(screen.getByRole('img', { name: 'Hour mosaic, 3 hours' })).toBeInTheDocument()
    const legend = screen.getByTestId('fog-legend')
    expect(within(legend).getByText('Prior experience: 2 h')).toBeInTheDocument()
    expect(within(legend).getByText('Math: 1 h')).toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByText('Seven')).toBeInTheDocument()
  })
})
