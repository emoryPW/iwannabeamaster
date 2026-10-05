import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { RULES } from '@shared/constants'
import type { Rules } from '@shared/constants'
import { at, emptyDocState, makeCtx, node, session } from '@shared/testing'
import type { DayKey, DocState, Session } from '@shared/types'
import { creditedDays } from './credit'
import { DAY, H, dayNum, keyOf } from './days'
import type { DayInfo } from './days'
import { addManual } from './sessions'
import { EMPTY_STREAK, computeStreak } from './streaks'

const D0 = dayNum('2026-01-01')
const k = (i: number): DayKey => keyOf(D0 + i)
/** A practiced day `i` (sec of credited time), starting 10:00 UTC. */
function mk(entries: [number, number?][]): Map<DayKey, DayInfo> {
  const m = new Map<DayKey, DayInfo>()
  for (const [i, sec = 900] of entries) {
    const start = (D0 + i) * DAY + 10 * H
    m.set(k(i), { sec, firstStart: start, lastEnd: start + sec * 1000 })
  }
  return m
}
const run = (from: number, to: number): [number, number?][] =>
  Array.from({ length: to - from + 1 }, (_, i) => [from + i])
const noTokens: Rules = { ...RULES, restTokens: { ...RULES.restTokens, enabled: false } }

function world(sessions: Session[]): DocState {
  const st = emptyDocState()
  for (const n of [
    node({ id: 'm1', parentId: null }),
    node({ id: 'n1', parentId: 'm1' }),
    node({ id: 'm2', parentId: null }),
    node({ id: 'n2', parentId: 'm2', masteryId: 'm2' })
  ])
    st.nodes.set(n.id, n)
  for (const s of sessions) st.sessions.set(s.id, s)
  return st
}
const sess = (id: string, local: string, min: number, over: Partial<Session> = {}): Session =>
  session({ id, startedAt: at(local), durationSec: min * 60, ...over })

describe('STK-01 empty and grace', () => {
  it('no days gives zeros', () => {
    expect(computeStreak(new Map(), '2026-03-01')).toEqual(EMPTY_STREAK)
  })
  it('practice yesterday only is at risk until the boundary passes', () => {
    const r = computeStreak(mk([[9]]), k(10))
    expect(r).toMatchObject({ current: 1, best: 1, atRisk: true })
    const gone = computeStreak(mk([[9]]), k(11))
    expect(gone).toMatchObject({ current: 0, best: 1, atRisk: false })
  })
  it('practice today is not at risk', () => {
    expect(computeStreak(mk([[10]]), k(10))).toMatchObject({ current: 1, atRisk: false })
  })
  it('after a 120-day run and a break the best stays 120', () => {
    const r = computeStreak(mk([...run(0, 119), [130]]), k(130))
    expect(r.best).toBe(120)
    expect(r.current).toBe(1)
  })
})

describe('STK-02 practice threshold', () => {
  const now = at('2026-03-10T12:00')
  const sec = (ss: Session[]): number | undefined =>
    creditedDays(world(ss), { dsh: 4, nowMs: now }).get('2026-03-09')?.sec
  it('14 min is not practiced, 15 min is, 8+7 min over two sessions is', () => {
    const t = (s: Session[]) =>
      computeStreak(creditedDays(world(s), { dsh: 4, nowMs: now }), '2026-03-09').current
    expect(t([sess('a', '2026-03-09T10:00', 14)])).toBe(0)
    expect(t([sess('a', '2026-03-09T10:00', 15)])).toBe(1)
    expect(t([sess('a', '2026-03-09T10:00', 8), sess('b', '2026-03-09T12:00', 7)])).toBe(1)
    expect(sec([sess('a', '2026-03-09T10:00', 8), sess('b', '2026-03-09T12:00', 7)])).toBe(900)
  })
  it('a custom practiceDaySec moves the threshold', () => {
    const r = { ...RULES, practiceDaySec: 60 }
    expect(computeStreak(mk([[10, 60]]), k(10), r).current).toBe(1)
    expect(computeStreak(mk([[10, 59]]), k(10), r).current).toBe(0)
  })
})

describe('STK-03 progress-only sessions', () => {
  it('never extend a streak', () => {
    const ss = [
      sess('a', '2026-03-08T10:00', 60),
      sess('b', '2026-03-09T10:00', 60, { credit: 'progress' }),
      sess('c', '2026-03-10T10:00', 60, { source: 'baseline', credit: 'progress' })
    ]
    const days = creditedDays(world(ss), { dsh: 4, nowMs: at('2026-03-10T12:00') })
    expect(computeStreak(days, '2026-03-10')).toMatchObject({ best: 1, current: 0, atRisk: false })
  })
})

describe('STK-04 zone-jump bridge with tokens 0', () => {
  const now = at('2026-03-20T00:00')
  const chain = (ss: Session[], today: string) =>
    computeStreak(creditedDays(world(ss), { dsh: 4, nowMs: now }), today)
  it('an eastward jump under 22 h bridges the skipped date', () => {
    const r = chain(
      [
        sess('a', '2026-03-01T18:00', 20, {
          tzOffsetMin: -480,
          startedAt: at('2026-03-01T18:00', -480)
        }),
        sess('b', '2026-03-03T04:00', 20, {
          tzOffsetMin: 780,
          startedAt: at('2026-03-03T04:00', 780)
        })
      ],
      '2026-03-03'
    )
    expect(r.current).toBe(2)
    expect(r.tokensUsed).toBe(0)
  })
  it('a missed day in the same zone breaks the chain', () => {
    const r = chain(
      [sess('a', '2026-03-01T18:00', 20), sess('b', '2026-03-03T10:00', 20)],
      '2026-03-03'
    )
    expect(r).toMatchObject({ current: 1, best: 1 })
  })
  it('a 23 h DST day does not bridge a genuinely missed day', () => {
    const la = -480
    const pdt = -420
    const r = chain(
      [
        sess('a', '2026-03-07T03:35', 15, {
          tzOffsetMin: la,
          startedAt: at('2026-03-08T03:35', la)
        }),
        sess('b', '2026-03-09T04:00', 20, {
          tzOffsetMin: pdt,
          startedAt: at('2026-03-09T04:00', pdt)
        })
      ],
      '2026-03-09'
    )
    expect(r).toMatchObject({ current: 1, best: 1 })
  })
})

describe('STK-05 scopes', () => {
  it('A on Monday and B on Tuesday: global 2, A 1, B 1', () => {
    const ss = [
      sess('a', '2026-03-02T10:00', 30, { nodeId: 'n1' }),
      sess('b', '2026-03-03T10:00', 30, { nodeId: 'n2' })
    ]
    const st = world(ss)
    const o = { dsh: 4, nowMs: at('2026-03-03T12:00') }
    const today = '2026-03-03'
    expect(computeStreak(creditedDays(st, o), today).current).toBe(2)
    expect(computeStreak(creditedDays(st, { ...o, masteryId: 'm1' }), today)).toMatchObject({
      best: 1,
      current: 1
    })
    expect(computeStreak(creditedDays(st, { ...o, masteryId: 'm2' }), today)).toMatchObject({
      best: 1,
      current: 1
    })
  })
})

describe('STK-06 day boundary', () => {
  it('10+10 min across the boundary at threshold 15: neither day is practiced', () => {
    const s = sess('a', '2026-03-09T03:50', 20)
    const days = creditedDays(world([s]), { dsh: 4, nowMs: at('2026-03-10T00:00') })
    expect(days.get('2026-03-08')?.sec).toBe(600)
    expect(days.get('2026-03-09')?.sec).toBe(600)
    expect(computeStreak(days, '2026-03-09')).toMatchObject({ best: 0, current: 0 })
  })
})

describe('STK-07 backfill within the manual window', () => {
  it('a manual entry for yesterday repairs and extends the streak', () => {
    const ctx = makeCtx({ now: at('2026-03-10T09:00') })
    const base = [sess('a', '2026-03-08T10:00', 30), sess('c', '2026-03-10T08:00', 30)]
    const st = world(base)
    const o = { dsh: 4, nowMs: ctx.now() }
    expect(computeStreak(creditedDays(st, o), '2026-03-10')).toMatchObject({
      current: 1,
      tokens: 0
    })
    const added = addManual(st, ctx, {
      nodeId: 'n1',
      startedAt: at('2026-03-09T10:00'),
      durationSec: 1800
    })
    expect(added.ok).toBe(true)
    if (added.ok) st.sessions.set(added.value.id, added.value)
    expect(computeStreak(creditedDays(st, o), '2026-03-10')).toMatchObject({ current: 3, best: 3 })
  })
})

describe('STK-08..13 Rest Tokens', () => {
  it('STK-08 a token is earned on the 6th chain day', () => {
    expect(computeStreak(mk(run(0, 4)), k(4)).tokens).toBe(0)
    expect(computeStreak(mk(run(0, 5)), k(5)).tokens).toBe(1)
  })
  it('STK-09 a bridged day keeps the length without adding to it', () => {
    const r = computeStreak(mk([...run(0, 5), ...run(7, 7)]), k(7))
    expect(r).toMatchObject({ current: 7, best: 7, tokens: 0, tokensUsed: 1, practicedDays: 7 })
  })
  it('STK-10 tokens cap at 3', () => {
    expect(computeStreak(mk(run(0, 29)), k(29))).toMatchObject({ tokens: 3, current: 30 })
  })
  it('STK-11 a missed day with no token breaks the chain', () => {
    const r = computeStreak(mk([...run(0, 2), [4]]), k(4))
    expect(r).toMatchObject({ current: 1, best: 3, tokensUsed: 0 })
  })
  it('STK-12 a zone jump bridge costs no token', () => {
    const m = mk(run(0, 5))
    const start = (D0 + 6) * DAY + 20 * H
    // day 6 missing; day 7 starts under 22 h after day 5 ended (eastward flight)
    m.set(k(7), { sec: 900, firstStart: start, lastEnd: start + 900_000 })
    m.set(k(5), { sec: 900, firstStart: (D0 + 6) * DAY + 1 * H, lastEnd: (D0 + 6) * DAY + 2 * H })
    const r = computeStreak(m, k(7))
    expect(r).toMatchObject({ tokens: 1, tokensUsed: 0, current: 7 })
  })
  it('STK-13 a backfill un-consumes the token', () => {
    const gap = computeStreak(mk([...run(0, 5), [7]]), k(7))
    expect(gap).toMatchObject({ tokensUsed: 1, tokens: 0, current: 7 })
    const filled = computeStreak(mk(run(0, 7)), k(7))
    expect(filled).toMatchObject({ tokensUsed: 0, tokens: 1, current: 8 })
  })
  it('disabled tokens give strict consecutive days (cap 0)', () => {
    expect(computeStreak(mk(run(0, 9)), k(9), noTokens)).toMatchObject({ tokens: 0, current: 10 })
    expect(computeStreak(mk([...run(0, 5), [7]]), k(7), noTokens)).toMatchObject({
      current: 1,
      best: 6
    })
  })
  it('every and cap come from the rules', () => {
    const r: Rules = { ...RULES, restTokens: { enabled: true, every: 2, cap: 1 } }
    expect(computeStreak(mk(run(0, 5)), k(5), r).tokens).toBe(1)
    expect(computeStreak(mk(run(0, 1)), k(1), r).tokens).toBe(1)
  })
})

describe('STK-14 gap-based oracle', () => {
  interface Spec {
    sec: number
    off: number
    span: number
  }
  /** Independent form: practiced runs separated by gaps of missed dates; today stays open. */
  function oracle(specs: Spec[], from: number, rules: Rules) {
    const need = rules.practiceDaySec
    const every = rules.restTokens.every
    const cap = rules.restTokens.enabled ? rules.restTokens.cap : 0
    const today = specs.length - 1
    const start = (i: number): number => (D0 + i) * DAY + specs[i].off
    const end = (i: number): number => start(i) + specs[i].span
    const pr: number[] = []
    for (let i = from; i <= today; i++) if (specs[i].sec >= need) pr.push(i)
    let len = 0,
      tokens = 0,
      best = 0,
      used = 0
    const gap = (g: number, bridge: boolean): void => {
      if (g <= 0 || bridge) return
      if (g <= tokens) {
        tokens -= g
        used += g
      } else {
        used += tokens
        tokens = 0
        len = 0
      }
    }
    let prev = -1
    for (const p of pr) {
      if (prev >= 0) {
        const g = p - prev - 1
        gap(g, g === 1 && start(p) - end(prev) < 22 * H)
      }
      len++
      best = Math.max(best, len)
      if (every > 0 && len % every === 0) tokens = Math.min(cap, tokens + 1)
      prev = p
    }
    const practicedToday = pr[pr.length - 1] === today
    if (!practicedToday) gap(today - 1 - prev, false)
    return {
      current: len,
      best,
      tokens,
      tokensUsed: used,
      practicedDays: pr.length,
      atRisk: len > 0 && !practicedToday
    }
  }
  const specArb = fc.record({
    sec: fc.oneof(fc.integer({ min: 0, max: 899 }), fc.integer({ min: 900, max: 3600 })),
    off: fc.integer({ min: -12 * H, max: 36 * H }),
    span: fc.integer({ min: 0, max: 20 * H })
  })
  it('matches the oracle for random day sets, zone jumps, thresholds and rules', () => {
    fc.assert(
      fc.property(
        fc.array(specArb, { minLength: 1, maxLength: 60 }),
        fc.integer({ min: 1, max: 8 }),
        fc.integer({ min: 0, max: 4 }),
        fc.boolean(),
        (specs, every, cap, enabled) => {
          const rules: Rules = { ...RULES, restTokens: { enabled, every, cap } }
          const from = specs.findIndex((s) => s.sec >= rules.practiceDaySec)
          if (from < 0) return true
          const days = new Map<DayKey, DayInfo>()
          specs.forEach((s, i) => {
            const st = (D0 + i) * DAY + s.off
            days.set(k(i), { sec: s.sec, firstStart: st, lastEnd: st + s.span })
          })
          expect(computeStreak(days, k(specs.length - 1), rules)).toEqual(
            oracle(specs, from, rules)
          )
          return true
        }
      ),
      { numRuns: 500 }
    )
  })
})
