import { describe, expect, it } from 'vitest'
import { mosaicView } from './mastery'
import { aiWorld, log } from './testkit'

describe('QST-15 mosaicView rolled', () => {
  const st = aiWorld({
    sessions: [
      log('base', 'm1', 120, '2026-01-01T08:00', { source: 'baseline', credit: 'progress' }),
      log('manual', 'math', 180, '2026-03-02T08:00', { source: 'manual', credit: 'progress' })
    ]
  })
  it('turns every rolled hour into a cell', () => {
    const v = mosaicView(st, 'm1', { rolled: true })!
    expect(v.cells).toHaveLength(5)
    expect(v.branches.map((b) => b.title)).toEqual(['Math'])
  })
  it('keeps the default result: progress-only time is not a cell', () => {
    const v = mosaicView(st, 'm1')!
    expect(v.cells).toHaveLength(2)
    expect(v.creditedSec).toBe(0)
  })
})
