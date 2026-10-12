import { describe, expect, it } from 'vitest'
import { DAY_RING, SIGNPOST, lightFrameGrid } from './LightFrame'

describe('light beat frames', () => {
  it('draws every tier shape at 16 and 24 art px', () => {
    for (const size of [16, 24] as const) {
      const shapes = new Set<string>()
      for (const tier of [1, 2, 3, 4] as const) {
        const g = lightFrameGrid(tier, size)
        expect(g).toHaveLength(size)
        for (const row of g) expect(row).toHaveLength(size)
        shapes.add(g.join('|'))
      }
      expect(shapes.size).toBe(4)
    }
  })
  it('keeps the signpost and day ring on 12 x 12 grids (inside the 16 frame)', () => {
    for (const g of [SIGNPOST, DAY_RING]) {
      expect(g).toHaveLength(12)
      for (const row of g) expect(row).toHaveLength(12)
    }
  })
})
