// Tests for the pixel icon lookup (P/icons.ts).
// Verifies every generated name resolves at every declared size.

import { describe, it, expect } from 'vitest'
import { ICON_NAMES } from '@shared/iconNames'
import {
  ICON_REFS,
  HAND_OVERRIDES,
  handKeys,
  isHandKey,
  wholeHandNames,
  toPaths
} from '../_kit/icons'
import { iconRuns, hasIcon, loadIconModules, missingHandGrids, type IconRuns } from './icons'

describe('pixel icon lookup', () => {
  it('resolves every generated name at every declared size', () => {
    for (const name of ICON_NAMES) {
      const ref = ICON_REFS[name]
      if (ref.kind === 'hand') continue // hand icons not yet authored

      for (const size of ref.sizes) {
        if (isHandKey(name, size)) continue // hand grid, drawn by R3d
        const runs = iconRuns(name, size)
        expect(runs, `${name}@${String(size)} should resolve`).toBeDefined()
        if (runs) {
          expect(runs.outline, `${name}@${String(size)} outline`).not.toBe('')
          expect(runs.hi, `${name}@${String(size)} hi`).not.toBe('')
          expect(runs.base, `${name}@${String(size)} base`).not.toBe('')
          expect(runs.shade, `${name}@${String(size)} shade`).not.toBe('')
        }
      }
    }
  })

  it('hasIcon returns true for generated icons', () => {
    expect(hasIcon('nav.home')).toBe(true)
    expect(hasIcon('region.0')).toBe(true)
    expect(hasIcon('glyph.clock')).toBe(true)
  })

  it('hand icons drawn by R3d resolve like generated ones', () => {
    // nav.plan and ui.hand have no generated data; their grids come from P/sprites/icons.*.ts (R3d).
    expect(hasIcon('nav.plan')).toBe(true)
    expect(hasIcon('ui.hand')).toBe(true)
    expect(iconRuns('nav.plan', 24)).toBeDefined()
    expect(iconRuns('ui.hand', 12)).toBeDefined()
  })

  it('nearestSize falls back to the closest available size', () => {
    // nav.home is generated at 24 and 20; requesting 32 should fall back to 24
    const runs = iconRuns('nav.home', 32)
    expect(runs).toBeDefined()
    expect(runs).toBe(iconRuns('nav.home', 24))
  })

  it('resolves a hand grid from a fixture module', () => {
    const into: Record<string, IconRuns> = {}
    loadIconModules(
      {
        fixture: {
          grids: {
            'set.hours@12': [
              [0, 1, 1, 0],
              [1, 2, 3, 1],
              [1, 3, 4, 1]
            ]
          }
        }
      },
      into
    )
    const runs = into['set.hours@12']
    expect(runs.outline).toBe('M1 0h2v1h-2zM0 1h1v1h-1zM3 1h1v1h-1zM0 2h1v1h-1zM3 2h1v1h-1z')
    expect(runs.hi).toBe('M1 1h1v1h-1z')
    expect(runs.base).toBe('M2 1h1v1h-1zM1 2h1v1h-1z')
    expect(runs.shade).toBe('M2 2h1v1h-1z')
    expect(toPaths([[1, 1, 0]]).outline).toBe('M0 0h2v1h-2z')
  })

  it('missingHandGrids lists keys without a grid', () => {
    expect(missingHandGrids({ 'a@1': {} }, ['a@1', 'b@2'])).toEqual(['b@2'])
  })

  it('hand keys cover overrides and whole-name hand entries', () => {
    const keys = handKeys()
    for (const k of HAND_OVERRIDES) expect(keys).toContain(k)
    for (const n of wholeHandNames()) {
      for (const s of ICON_REFS[n].sizes) expect(keys).toContain(`${n}@${String(s)}`)
    }
    for (const n of ['set.hours', 'log.timer', 'nav.benchmarks', 'nav.plan'] as const) {
      expect(wholeHandNames()).toContain(n)
    }
  })
})
