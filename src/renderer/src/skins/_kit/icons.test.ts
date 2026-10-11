// Parity of the renderer's hand-override list with the generator plan.
import { describe, it, expect } from 'vitest'
import { HAND_OVERRIDES, handKeys, wholeHandNames, isHandKey, toPaths } from './icons'
import * as plan from '../../../../../scripts/lib/pixel-icon-plan.mjs'

describe('K/icons HAND_OVERRIDES', () => {
  it('equals the generator plan list', () => {
    expect([...HAND_OVERRIDES]).toEqual((plan as { HAND_OVERRIDES: string[] }).HAND_OVERRIDES)
  })
  it('hand keys, whole-name entries and toPaths', () => {
    expect(handKeys()).toContain('nav.plan@24')
    expect(wholeHandNames()).toContain('log.import')
    expect(isHandKey('nav.home', 24)).toBe(false)
    expect(toPaths([[0, 4, 4]]).shade).toBe('M1 0h2v1h-2z')
  })
})
