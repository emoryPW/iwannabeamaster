import { describe, expect, it } from 'vitest'
import { parseCelebrate } from './devCelebrate'

describe('parseCelebrate', () => {
  it('reads material:<badge>:<n>', () => {
    expect(parseCelebrate('material:plan-day:10')).toEqual({ badge: 'plan-day', to: 10 })
  })
  it('rejects anything else', () => {
    expect(parseCelebrate(undefined)).toBeNull()
    expect(parseCelebrate('rank:3')).toBeNull()
    expect(parseCelebrate('material:x:123')).toBeNull()
  })
})
