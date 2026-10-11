// R8c: painters of the Pixel Quest skin on the Ctx2D seam (no canvas needed). The camp is drawn once per
// size, the fog map once per change; both are budgeted at 100 ms, asserted at 5x.
import { describe, expect, it } from 'vitest'
import type { MosaicBranchView, MosaicCellView } from '@shared/views'
import type { Ctx2D } from '../../visuals/mosaic'
import { drawCamp } from './camp/drawCamp'
import { FOG_SIZE, FOG_TOTAL, paintFog } from './fog/paintFog'

const BUDGET_MS = 100
const FACTOR = 5

class CountingCtx implements Ctx2D {
  fillStyle: string | CanvasGradient | CanvasPattern = '#000'
  rects = 0
  fillRect(): void {
    this.rects++
  }
}

function timed(fn: () => unknown): number {
  const label = expect.getState().currentTestName ?? ''
  const runs: number[] = []
  for (let i = 0; i < 3; i++) {
    const t = performance.now()
    fn()
    runs.push(performance.now() - t)
  }
  const median = runs.sort((a, b) => a - b)[1]
  if (process.env.IWBAM_PERF_LOG) console.info(`perf ${median.toFixed(2)} ms  ${label}`)
  return median
}

describe('R8c perf: pixel painters', () => {
  it(`drawCamp (480 x 162 art px, top rank, flame 4) stays within ${BUDGET_MS} ms at ${FACTOR}x`, () => {
    const spec = { w: 480, h: 162, seed: 7, rank: 11, flameLevel: 4 as const }
    const c = new CountingCtx()
    drawCamp(c, spec)
    expect(c.rects).toBeGreaterThan(0)
    expect(timed(() => drawCamp(new CountingCtx(), spec))).toBeLessThan(BUDGET_MS * FACTOR)
  })

  it(`paintFog for 10,000 cells stays within ${BUDGET_MS} ms at ${FACTOR}x`, () => {
    const branches: MosaicBranchView[] = Array.from({ length: 4 }, (_, i) => ({
      id: `b${i}`,
      title: `b${i}`,
      color: '#fff',
      hours: 2500
    })) as unknown as MosaicBranchView[]
    const cells: MosaicCellView[] = Array.from({ length: FOG_TOTAL }, (_, i) => ({
      branch: i < 500 ? -1 : (i >> 4) % 4,
      fraction: 1
    }))
    for (const order of ['square', 'rows'] as const) {
      const args = { cells, branches, level: 40, order }
      const c = new CountingCtx()
      const calls = paintFog(c, args)
      expect(calls).toBe(c.rects)
      expect(FOG_SIZE).toBe(200)
      expect(timed(() => paintFog(new CountingCtx(), args))).toBeLessThan(BUDGET_MS * FACTOR)
    }
  })
})
