// SKN-08: the base part set is complete (needs R2e1's files too).
import { describe, expect, it } from 'vitest'
import { PART_NAMES } from '../types'
import { baseParts } from './index'

const files = import.meta.glob<{ part?: { name: string } }>(['./*.tsx', '!./*.test.tsx'], {
  eager: true
})

describe('SKN-08 baseParts is complete', () => {
  it('has all 17 keys', () => {
    expect(Object.keys(baseParts).sort()).toEqual([...PART_NAMES].sort())
    expect(PART_NAMES).toHaveLength(17)
  })

  it('every key is backed by a real part file, not the placeholder', () => {
    const names = Object.values(files)
      .map((m) => m.part?.name)
      .filter(Boolean)
      .sort()
    expect(names).toEqual([...PART_NAMES].sort())
    expect(PART_NAMES.filter((n) => baseParts[n].name === 'Placeholder')).toEqual([])
  })
})
