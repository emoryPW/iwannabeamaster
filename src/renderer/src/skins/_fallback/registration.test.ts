// Import-order-independent guard: the first import is the registry, before the ui barrel.
import { describe, expect, it } from 'vitest'
import { baseParts } from './index'

describe('base part registration', () => {
  it('DayRing is the real part, not the placeholder', () => {
    expect(baseParts.DayRing.name).toBe('DayRing')
  })
})
