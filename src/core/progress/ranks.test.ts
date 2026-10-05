import { describe, expect, it } from 'vitest'
import { detectRankUp, rankFor, rankMarkKey, rankProgress, raiseRankMark } from './ranks'

const H = 3600

describe('ranks', () => {
  it('rankFor follows the 12 thresholds', () => {
    expect(rankFor(0).name.en).toBe('Newcomer')
    expect(rankFor(10 * H - 1).index).toBe(0)
    expect(rankFor(10 * H).name.en).toBe('Explorer')
    expect(rankFor(9000 * H).name['zh-CN']).toBe('出神入化')
    expect(rankFor(10_000 * H).name.en).toBe('Master')
    expect(rankFor(-5).index).toBe(0)
  })

  it('rankProgress is a fraction towards the next rank', () => {
    const p = rankProgress(30 * H)
    expect(p.rank.index).toBe(1)
    expect(p.next?.index).toBe(2)
    expect(p.intoSec).toBe(20 * H)
    expect(p.spanSec).toBe(40 * H)
    expect(p.remainingSec).toBe(20 * H)
    expect(p.fraction).toBe(0.5)
    expect(p.gold).toBe(false)
  })

  it('past 10,000 h the bonsai is gold and keeps counting', () => {
    const p = rankProgress(10_500 * H)
    expect(p).toMatchObject({ gold: true, next: null, fraction: 1, remainingSec: 0 })
    expect(p.intoSec).toBe(500 * H)
  })

  it('detectRankUp fires for a time-adding mutation above the mark', () => {
    expect(detectRankUp(9 * H, 11 * H, 0)).toEqual({ from: 0, to: 1 })
    expect(detectRankUp(0, 600 * H, 0)).toEqual({ from: 0, to: 5 }) // several ranks, one RankUp
  })

  it('does not fire when nothing is added, on a deletion replay or below the mark', () => {
    expect(detectRankUp(11 * H, 11 * H, 0)).toBeNull()
    expect(detectRankUp(60 * H, 11 * H, 0)).toBeNull()
    expect(detectRankUp(9 * H, 12 * H, 1)).toBeNull()
    expect(detectRankUp(11 * H, 12 * H, 2)).toBeNull()
  })

  it('a missing mark counts as the rank before the mutation', () => {
    expect(detectRankUp(1 * H, 2 * H, undefined)).toBeNull()
    expect(detectRankUp(9 * H, 11 * H, undefined)).toEqual({ from: 0, to: 1 })
  })

  it('the mark is grow-only and keyed per mastery', () => {
    expect(raiseRankMark(undefined, 60 * H)).toBe(2)
    expect(raiseRankMark(5, 60 * H)).toBe(5)
    expect(raiseRankMark(1, -3)).toBe(1)
    expect(rankMarkKey('m1')).toBe('rankCelebrated:m1')
  })
})
