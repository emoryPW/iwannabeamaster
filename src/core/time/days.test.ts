import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { at, session } from '@shared/testing'
import {
  DAY,
  dayKey,
  dayNum,
  dayPieces,
  keyOf,
  nextBoundary,
  splitByDay,
  wallToEpoch
} from './days'
import { hostTzOffsetMin } from './tz'

const sess = (start: number, durationSec: number, tzOffsetMin = 0) => ({
  startedAt: start,
  durationSec,
  tzOffsetMin
})

describe('DAY-01 day start', () => {
  it('03:59 belongs to the previous day, 04:00 to the new one', () => {
    expect(dayKey(at('2026-03-02T03:59'), 0, 4)).toBe('2026-03-01')
    expect(dayKey(at('2026-03-02T04:00'), 0, 4)).toBe('2026-03-02')
  })
  it('nextBoundary is the next dayStart in local time', () => {
    expect(nextBoundary(at('2026-03-02T03:59'), 0, 4)).toBe(at('2026-03-02T04:00'))
    expect(nextBoundary(at('2026-03-02T04:00'), 0, 4)).toBe(at('2026-03-03T04:00'))
    expect(nextBoundary(at('2026-03-02T01:00', 540), 540, 4)).toBe(at('2026-03-02T04:00', 540))
  })
  it('dayNum and keyOf are inverse', () => {
    expect(keyOf(dayNum('2028-02-29'))).toBe('2028-02-29')
    expect(dayNum('2026-03-02') - dayNum('2026-03-01')).toBe(1)
  })
})

describe('DAY-02 splitting', () => {
  it('03:00-06:00 with dayStart 4 gives 3600 s to the prior day and 7200 s to the new one', () => {
    const m = splitByDay(sess(at('2026-03-02T03:00'), 3 * 3600), 4)
    expect(m.get('2026-03-01')).toBe(3600)
    expect(m.get('2026-03-02')).toBe(7200)
  })
  it('conserves seconds for random sessions (2000 cases)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 946_684_800, max: 4_000_000_000 }),
        fc.integer({ min: 1, max: 43_200 * 3 }),
        fc.integer({ min: -720, max: 840 }),
        fc.integer({ min: 0, max: 6 }),
        (startSec, durationSec, off, dsh) => {
          const m = splitByDay(sess(startSec * 1000, durationSec, off), dsh)
          let sum = 0
          for (const v of m.values()) {
            expect(Number.isInteger(v)).toBe(true)
            sum += v
          }
          return sum === durationSec
        }
      ),
      { numRuns: 2000 }
    )
  })
  it('fractional start seconds never give fractional piece seconds (R8d 1)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 946_684_800_000, max: 4_000_000_000_000 }),
        fc.integer({ min: 1, max: 43_200 * 3 }),
        fc.integer({ min: -720, max: 840 }),
        fc.integer({ min: 0, max: 6 }),
        (startMs, durationSec, off, dsh) => {
          const s = sess(startMs, durationSec, off)
          let sum = 0
          for (const p of dayPieces(s, dsh)) {
            if (!Number.isInteger(p.sec) || p.sec < 0) return false
            sum += p.sec
          }
          for (const v of splitByDay(s, dsh).values()) if (!Number.isInteger(v)) return false
          return sum === durationSec
        }
      ),
      { numRuns: 2000 }
    )
  })
  it('a session crossing the day start at .5 s splits into whole seconds', () => {
    const m = splitByDay(sess(at('2026-03-02T03:59:30') + 500, 100), 4)
    expect([...m.values()].every(Number.isInteger)).toBe(true)
    expect([...m.values()].reduce((a, b) => a + b, 0)).toBe(100)
  })
  it('pieces are contiguous and each lies inside one day', () => {
    const s = sess(at('2026-03-02T22:00'), 30 * 3600)
    const p = dayPieces(s, 4)
    expect(p[0]?.start).toBe(s.startedAt)
    for (let i = 1; i < p.length; i++) expect(p[i]?.start).toBe(p[i - 1]?.end)
    for (const x of p) expect(dayKey(x.end - 1, 0, 4)).toBe(x.key)
  })
})

describe('DAY-03 offsets', () => {
  it('+05:30 and +05:45 assign days by the stored offset', () => {
    expect(dayKey(at('2026-03-02T03:59', 330), 330, 4)).toBe('2026-03-01')
    expect(dayKey(at('2026-03-02T04:00', 330), 330, 4)).toBe('2026-03-02')
    expect(dayKey(at('2026-03-02T03:59', 345), 345, 4)).toBe('2026-03-01')
    expect(dayKey(at('2026-03-02T04:00', 345), 345, 4)).toBe('2026-03-02')
    const m = splitByDay(sess(at('2026-03-02T03:30', 345), 3600, 345), 4)
    expect([...m]).toEqual([
      ['2026-03-01', 1800],
      ['2026-03-02', 1800]
    ])
  })
  it('a session stored at -300 keeps its day after the device moves to +540', () => {
    const t = at('2026-03-05T23:00', -300)
    const s = sess(t, 1800, -300)
    expect([...splitByDay(s, 4).keys()]).toEqual(['2026-03-05'])
    // a later zone change of the device does not matter: only s.tzOffsetMin is read
    expect(dayKey(t, 540, 4)).toBe('2026-03-06')
    expect([...splitByDay(s, 4).keys()]).toEqual(['2026-03-05'])
  })
})

describe('DAY-04 calendar edges', () => {
  it('splits across a DST change using the stored offset and loses nothing', () => {
    const s = sess(at('2026-03-08T22:00', -480), 8 * 3600, -480)
    const m = splitByDay(s, 4)
    expect([...m.values()].reduce((a, b) => a + b, 0)).toBe(8 * 3600)
    expect(m.get('2026-03-08')).toBe(6 * 3600)
    expect(m.get('2026-03-09')).toBe(2 * 3600)
  })
  it('splits a 31 Dec rollover', () => {
    const m = splitByDay(sess(at('2026-12-31T23:00'), 10 * 3600), 0)
    expect(m.get('2026-12-31')).toBe(3600)
    expect(m.get('2027-01-01')).toBe(9 * 3600)
  })
  it('handles 29 Feb 2028', () => {
    const m = splitByDay(sess(at('2028-02-28T20:00'), 30 * 3600), 0)
    expect([...m]).toEqual([
      ['2028-02-28', 4 * 3600],
      ['2028-02-29', 24 * 3600],
      ['2028-03-01', 2 * 3600]
    ])
  })
})

describe('DAY-05 re-derivation and wall time', () => {
  it('changing dayStartHour re-derives the day from the same session', () => {
    const s = sess(at('2026-03-02T02:00'), 3600)
    expect([...splitByDay(s, 0).keys()]).toEqual(['2026-03-02'])
    expect([...splitByDay(s, 4).keys()]).toEqual(['2026-03-01'])
    expect(DAY).toBe(86_400_000)
  })

  const LA = (t: number): number =>
    t >= Date.UTC(2026, 2, 8, 10) && t < Date.UTC(2026, 10, 1, 9) ? -420 : -480
  const BERLIN = (t: number): number =>
    t >= Date.UTC(2026, 2, 29, 1) && t < Date.UTC(2026, 9, 25, 1) ? 120 : 60
  const AUCKLAND = (t: number): number =>
    t >= Date.UTC(2026, 8, 26, 14) || t < Date.UTC(2026, 3, 4, 14) ? 780 : 720

  it('an ordinary time uses the zone offset', () => {
    expect(wallToEpoch('2026-06-01T12:00', LA)).toBe(Date.UTC(2026, 5, 1, 19))
    expect(wallToEpoch('2026-01-15T12:30:15', LA)).toBe(Date.UTC(2026, 0, 15, 20, 30, 15))
    expect(wallToEpoch('2026-06-01T12:00', () => 345)).toBe(Date.UTC(2026, 5, 1, 12) - 345 * 60_000)
  })
  it('a nonexistent spring-forward time resolves forward', () => {
    // 2026-03-08 02:30 does not exist in Los Angeles: 03:30 PDT = 10:30Z
    expect(wallToEpoch('2026-03-08T02:30', LA)).toBe(Date.UTC(2026, 2, 8, 10, 30))
    expect(wallToEpoch('2026-03-08T02:00', LA)).toBe(Date.UTC(2026, 2, 8, 10, 0))
    // Berlin 2026-03-29 02:30 does not exist: 03:30 CEST = 01:30Z
    expect(wallToEpoch('2026-03-29T02:30', BERLIN)).toBe(Date.UTC(2026, 2, 29, 1, 30))
    expect(wallToEpoch('2026-03-08T03:00', LA)).toBe(Date.UTC(2026, 2, 8, 10, 0))
    expect(wallToEpoch('2026-03-08T01:59', LA)).toBe(Date.UTC(2026, 2, 8, 9, 59))
  })
  it('an ambiguous fall-back time takes the earlier instant', () => {
    // 2026-11-01 01:30 happens twice in Los Angeles; the first is PDT = 08:30Z
    expect(wallToEpoch('2026-11-01T01:30', LA)).toBe(Date.UTC(2026, 10, 1, 8, 30))
    expect(wallToEpoch('2026-10-25T02:30', BERLIN)).toBe(Date.UTC(2026, 9, 25, 0, 30))
    expect(wallToEpoch('2026-11-01T02:00', LA)).toBe(Date.UTC(2026, 10, 1, 10, 0))
    expect(wallToEpoch('2026-11-01T00:59', LA)).toBe(Date.UTC(2026, 10, 1, 7, 59))
  })
  it('works for a southern-hemisphere zone and rejects malformed input', () => {
    expect(wallToEpoch('2026-09-27T02:30', AUCKLAND)).toBe(Date.UTC(2026, 8, 26, 14, 30))
    expect(wallToEpoch('2026-04-05T02:30', AUCKLAND)).toBe(Date.UTC(2026, 3, 4, 13, 30))
    expect(wallToEpoch('nope', LA)).toBeNaN()
  })
  it('round-trips outside transitions for random times', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 364 }), fc.integer({ min: 0, max: 1439 }), (d, m) => {
        const t = Date.UTC(2026, 0, 1) + d * DAY + m * 60_000
        const local = t + LA(t) * 60_000
        const wall = new Date(local).toISOString().slice(0, 16)
        const back = wallToEpoch(wall, LA)
        const nearShift =
          Math.abs(t - Date.UTC(2026, 2, 8, 10)) < 3 * 3_600_000 ||
          Math.abs(t - Date.UTC(2026, 10, 1, 9)) < 3 * 3_600_000
        return nearShift || back === t - (t % 60_000)
      }),
      { numRuns: 500 }
    )
  })
})

describe('baseline sessions are never split', () => {
  it('splitByDay refuses a baseline session', () => {
    const b = session({ source: 'baseline', durationSec: 3600 })
    expect(() => splitByDay(b, 4)).toThrow(/baseline/)
  })
})

describe('tz', () => {
  it('hostTzOffsetMin mirrors Date and is a plain integer', () => {
    for (const t of [at('2026-01-15T12:00'), at('2026-07-15T12:00')]) {
      expect(hostTzOffsetMin(t)).toBe(-new Date(t).getTimezoneOffset() + 0)
      expect(Number.isInteger(hostTzOffsetMin(t))).toBe(true)
    }
    expect(Object.is(hostTzOffsetMin(at('2026-01-15T12:00')), -0)).toBe(false)
  })
  it('wallToEpoch with the host offset round-trips a wall time in any host zone', () => {
    const t = wallToEpoch('2026-03-15T09:00', hostTzOffsetMin)
    expect(new Date(t).getHours()).toBe(9)
    expect(new Date(t).getMinutes()).toBe(0)
  })
})
