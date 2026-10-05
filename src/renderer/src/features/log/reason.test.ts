// LOG-01: the badge reason follows RULES.
import { describe, expect, it } from 'vitest'
import { RULES, type Rules } from '@shared/constants'
import type { LogRowView } from '@shared/views'
import { reasonOf } from './reason'

const row = (over: Partial<LogRowView>): LogRowView => ({
  id: 's1',
  nodeId: 'n1',
  path: ['A'],
  nodeDeleted: false,
  startedAt: 0,
  durationSec: 1800,
  source: 'manual',
  badge: 'counts',
  note: '',
  flags: [],
  ...over
})
const rules = (w: number | null): Rules => ({
  ...RULES,
  credit: { manualWindowH: w, manualMaxH: 12 }
})

describe('LOG-01 reasonOf', () => {
  it('explains each case from the rules', () => {
    expect(reasonOf(row({ source: 'timer' }))).toEqual({ key: 'timer' })
    expect(reasonOf(row({}), rules(72))).toEqual({ key: 'manualInWindow', count: 72 })
    expect(reasonOf(row({}), rules(null))).toEqual({ key: 'manualAll' })
    expect(reasonOf(row({ badge: 'progress' }), rules(24))).toEqual({ key: 'manualOld', count: 24 })
    expect(reasonOf(row({ badge: 'progress' }), rules(0))).toEqual({ key: 'manualTimerOnly' })
    expect(reasonOf(row({ badge: 'progress', durationSec: 13 * 3600 }))).toEqual({
      key: 'manualTooLong',
      count: 12
    })
    expect(reasonOf(row({ badge: 'progress', source: 'baseline' }))).toEqual({ key: 'baseline' })
    expect(reasonOf(row({ badge: 'progress', source: 'import' }))).toEqual({ key: 'import' })
    expect(reasonOf(row({ badge: 'progress', flags: ['clockSkew'] }))).toEqual({ key: 'clockSkew' })
    expect(reasonOf(row({ badge: 'progress', source: 'timer', flags: ['overlap'] }))).toEqual({
      key: 'overlap'
    })
  })
})
