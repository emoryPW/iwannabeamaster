import { describe, expect, it } from 'vitest'
import { BADGE_IDS } from '@shared/materials'
import { at, makeCtx, session } from '@shared/testing'
import { world } from '../progress/testkit'
import { badgesView } from './materials'

const ctx = makeCtx({ now: at('2026-03-20T12:00') })

describe('badgesView', () => {
  it('lists every badge in order with no material at zero', () => {
    const v = badgesView(world(), ctx)
    expect(v.badges.map((b) => b.id)).toEqual([...BADGE_IDS])
    expect(v.badges[0]).toMatchObject({ count: 0, tier: -1, material: null, next: 1, remaining: 1 })
  })

  it('derives the count and tier from the records', () => {
    const sessions = Array.from({ length: 5 }, (_, i) =>
      session({ id: `s${i}`, startedAt: at(`2026-03-0${i + 1}T10:00`), durationSec: 1800 })
    )
    const b = badgesView(world({ sessions }), ctx).badges
    expect(b[0]).toMatchObject({ id: 'practice-day', count: 5, material: 'gold', next: 10 })
    expect(b[2]).toMatchObject({ id: 'focus', count: 5, material: 'gold' })
  })

  it('never drops below the saved mark after records are deleted', () => {
    const st = world({ marks: { 'material:practice-day': 12 } })
    const b = badgesView(st, ctx).badges[0]
    expect(b).toMatchObject({ count: 12, material: 'diamond', remaining: 8 })
  })
})
