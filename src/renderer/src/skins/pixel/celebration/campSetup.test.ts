import { describe, expect, it } from 'vitest'
import { HEROES } from '../sprites/hero'
import { CAMP_STEPS, STAGE_W, campSetupFrame } from './campSetup'

describe('camp setup hero position', () => {
  it('keeps the hero box inside 0..STAGE_W at every one of the 19 steps', () => {
    const w = HEROES[0][0].length
    let seen = 0
    for (let s = 0; s <= CAMP_STEPS; s++) {
      const x = campSetupFrame(s, 7).heroX
      if (x === null) continue
      seen++
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x + w).toBeLessThanOrEqual(STAGE_W)
    }
    expect(seen).toBe(4)
  })
})
