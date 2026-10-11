import { describe, expect, it } from 'vitest'
import { tentGrid } from './RestTokens'

describe('RestTokens hud tent', () => {
  it('is 10 x 8, yellow when lit and an outline when unused', () => {
    for (const lit of [true, false]) {
      const g = tentGrid(lit)
      expect(g).toHaveLength(8)
      expect(g.every((r) => r.length === 10)).toBe(true)
    }
    expect(tentGrid(true).join('')).toContain('Y')
    expect(tentGrid(false).join('')).not.toContain('Y')
  })
})
