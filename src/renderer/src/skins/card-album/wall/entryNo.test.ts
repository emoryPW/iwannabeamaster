// The collector number printed on a card-album achievement: its place in the full catalog, found by key.
import { describe, expect, it } from 'vitest'
import { getDefinitions } from '@shared/achievements'
import { RULES } from '@shared/constants'
import { entryLabel, entryNo } from './entryNo'

describe('entryNo', () => {
  it('numbers from the canonical catalog order', () => {
    expect(entryNo('HOURS_1')).toBe(1)
    expect(entryNo('TOTAL_HOURS_1')).toBe(13)
    const defs = getDefinitions()
    expect(defs).toHaveLength(111)
    const all = defs.map((d) => entryNo(d.key))
    expect(new Set(all).size).toBe(111)
    expect(all).toEqual(defs.map((_, i) => i + 1))
  })

  it('returns null for an unknown key', () => {
    expect(entryNo('NOT_A_KEY')).toBeNull()
  })

  it('pads to the width of the catalog', () => {
    expect(entryLabel(1)).toBe('001')
    expect(entryLabel(111)).toBe('111')
  })

  it('does not shift when rest tokens are disabled', () => {
    const all = getDefinitions().map((d) => d.key)
    const off = getDefinitions({ ...RULES, restTokens: { ...RULES.restTokens, enabled: false } })
    expect(off).toHaveLength(110)
    for (const d of off) expect(entryNo(d.key)).toBe(all.indexOf(d.key) + 1)
  })
})
