// Command semantics: undo, durability, credit rules, TMR-09a, benchmarks, settings, errors.
import type { Applied } from '@shared/contract'
import { at } from '@shared/testing'
import { describe, expect, it } from 'vitest'
import { DAY } from '../time/days'
import { rollup } from '../tree/rollup'
import { commit, createAI, findNode, logDay, must, rig, run } from './store.testkit'

const totals = (r: ReturnType<typeof rig>): Record<string, number> => {
  const out: Record<string, number> = {}
  for (const [id, t] of rollup(r.store.state())) out[id] = t.rolledSec
  return out
}

const hoursPending = (r: ReturnType<typeof rig>): string[] =>
  r.store
    .ledger()
    .pending()
    .map((u) => u.key)
    .filter((k) => /HOURS|STREAK/.test(k))

describe('delete and undo', () => {
  it('reassign-delete keeps ancestor totals and its undo restores them', () => {
    const r = rig()
    const root = createAI(r)
    const ch3 = findNode(r, 'Chapter 3 exercises')
    const linalg = findNode(r, 'Linear algebra')
    const math = findNode(r, 'Math')
    commit(r, ch3, 3600)
    const before = totals(r)
    const del = run(r, { t: 'node.delete', id: ch3, mode: 'reassign' })
    expect(del.durable).toBe(true)
    expect(del.undo).toMatchObject({ t: 'node.restore' })
    const after = totals(r)
    expect(after[math]).toBe(before[math])
    expect(after[root]).toBe(before[root])
    expect(after[linalg]).toBe(3600)
    expect(r.store.state().nodes.get(ch3)?.deletedAt).not.toBeNull()
    const undo = run(r, del.undo as never)
    expect(undo.durable).toBe(true)
    expect(totals(r)).toEqual(before)
    expect([...r.store.state().sessions.values()][0]?.nodeId).toBe(ch3)
  })

  it('cascade needs the typed title when there are hours, and its undo returns everything', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    commit(r, math, 3600)
    expect(r.store.execute({ t: 'node.delete', id: math, mode: 'cascade' })).toMatchObject({
      code: 'CONFIRM_MISMATCH'
    })
    expect(
      r.store.execute({ t: 'node.delete', id: math, mode: 'cascade', confirmTitle: 'math' })
    ).toMatchObject({ code: 'CONFIRM_MISMATCH' })
    const del = run(r, { t: 'node.delete', id: math, mode: 'cascade', confirmTitle: 'Math' })
    expect(r.store.getMetrics().totalCreditedSec).toBe(0)
    run(r, del.undo as never)
    expect(r.store.getMetrics().totalCreditedSec).toBe(3600)
  })

  it('an empty branch deletes without a typed title; a deleted node answers NODE_DELETED', () => {
    const r = rig()
    createAI(r)
    const ch3 = findNode(r, 'Chapter 3 exercises')
    run(r, { t: 'node.delete', id: ch3, mode: 'cascade' })
    expect(r.store.execute({ t: 'node.delete', id: ch3, mode: 'cascade' })).toMatchObject({
      code: 'NODE_DELETED'
    })
    expect(r.store.execute({ t: 'node.delete', id: 'zzz', mode: 'reassign' })).toMatchObject({
      code: 'NODE_DELETED'
    })
  })

  it('session and benchmark deletes carry their inverse', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    const seg = must(commit(r, math, 3600)).patch.sessions?.[0]?.id as string
    const d = run(r, { t: 'session.delete', id: seg })
    expect(d.undo).toEqual({ t: 'session.restore', id: seg })
    run(r, d.undo as never)
    const b = run(r, { t: 'benchmark.create', nodeId: math, label: 'x', thresholdMin: 120 })
    const bid = b.patch.benchmarks?.[0]?.id as string
    const bd = run(r, { t: 'benchmark.delete', id: bid })
    expect(bd.undo).toEqual({ t: 'benchmark.restore', id: bid })
    expect(bd.durable).toBe(false)
  })
})

describe('credit and Steam (PLAN 2.5)', () => {
  it('an entry older than 72 h earns nothing for Steam, a recent one does', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    const old = run(r, {
      t: 'session.addManual',
      nodeId: math,
      startedAt: r.ctx.now() - 100 * 3600_000,
      durationSec: 4 * 3600
    })
    expect(old.patch.sessions?.[0]).toMatchObject({ credit: 'progress', source: 'manual' })
    expect(old.events.some((e) => e.t === 'AchievementUnlocked')).toBe(false)
    expect(hoursPending(r)).toEqual([])
    expect(r.store.getMetrics().totalCreditedSec).toBe(0)
    const fresh = run(r, {
      t: 'session.addManual',
      nodeId: math,
      startedAt: r.ctx.now() - 5 * 3600_000,
      durationSec: 4 * 3600
    })
    expect(fresh.patch.sessions?.[0]?.credit).toBe('full')
    expect(
      r.store
        .ledger()
        .pending()
        .map((u) => u.key)
    ).toContain('HOURS_1')
  })

  it('a clock-skewed session earns nothing for Steam', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    r.ctx.setClockSkewed(true)
    const a = must(commit(r, math, 4 * 3600))
    expect(a.patch.sessions?.[0]).toMatchObject({ credit: 'progress', flags: { clockSkew: true } })
    expect(hoursPending(r)).toEqual([])
    expect(a.summary?.creditedSec).toBe(0)
    expect(a.summary?.addedSec).toBe(4 * 3600)
  })

  it('TMR-09a: a manual entry overlapping the running timer answers OVERLAP', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    const timer = { startedAt: r.ctx.now() - 30 * 60_000 }
    const cmd = {
      t: 'session.addManual',
      nodeId: math,
      startedAt: r.ctx.now() - 45 * 60_000,
      durationSec: 1800
    } as const
    expect(r.store.execute(cmd, { timer })).toMatchObject({ ok: false, code: 'OVERLAP' })
    expect(r.store.execute(cmd).ok).toBe(true) // without a running timer the same entry is fine
    const earlier = { ...cmd, startedAt: r.ctx.now() - 3 * 3600_000 }
    expect(r.store.execute(earlier, { timer }).ok).toBe(true)
    expect(r.store.execute({ t: 'session.update', id: 'x' }, { timer })).toMatchObject({
      code: 'INVALID_INPUT'
    })
  })

  it('a timer commit is idempotent and a segment under 5 s is refused', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    const seg = {
      segmentId: 's1',
      runId: 'r1',
      nodeId: math,
      startedAt: r.ctx.now() - 600_000,
      durationSec: 600,
      tzOffsetMin: 0,
      flags: {}
    }
    const first = must(r.store.commitTimerSegment(seg))
    expect(first.durable).toBe(true)
    expect(first.summary?.sessionId).toBe('s1')
    const v = r.store.version()
    expect(must(r.store.commitTimerSegment(seg)).patch).toEqual({})
    expect(r.store.version()).toBe(v)
    expect(r.store.commitTimerSegment({ ...seg, segmentId: 's2', durationSec: 4 })).toMatchObject({
      code: 'TOO_SHORT'
    })
  })
})

describe('durability', () => {
  it('time-changing commands are durable, others are not', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    const manual = run(r, {
      t: 'session.addManual',
      nodeId: math,
      startedAt: r.ctx.now() - 7200_000,
      durationSec: 1800
    })
    expect(manual.durable).toBe(true)
    const sid = manual.patch.sessions?.[0]?.id as string
    expect(run(r, { t: 'session.update', id: sid, durationSec: 2400 }).durable).toBe(true)
    expect(run(r, { t: 'session.delete', id: sid }).durable).toBe(true)
    expect(run(r, { t: 'session.restore', id: sid }).durable).toBe(true)
    expect(run(r, { t: 'session.addBaseline', nodeId: math, durationSec: 3600 }).durable).toBe(true)
    expect(run(r, { t: 'node.create', parentId: math, title: 'x', targetMin: 5 }).durable).toBe(
      false
    )
    expect(run(r, { t: 'settings.update', dailyTargetMin: 60 }).durable).toBe(false)
    expect(
      run(r, { t: 'plan.create', nodeId: math, day: '2026-01-01', plannedMin: 30 }).durable
    ).toBe(false)
    expect(
      run(r, { t: 'mastery.create', title: 'Plain', lang: 'en', baselineMin: 60 }).durable
    ).toBe(true)
  })
})

describe('benchmarks and events', () => {
  it('coalesces several benchmarks into one BenchmarkReached and clears silently', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    const b1 = run(r, { t: 'benchmark.create', nodeId: math, label: 'a', thresholdMin: 60 }).patch
      .benchmarks?.[0]?.id as string
    run(r, { t: 'benchmark.create', nodeId: math, label: 'b', thresholdMin: 90 })
    const a = must(commit(r, math, 2 * 3600))
    const reached = a.events.filter((e) => e.t === 'BenchmarkReached')
    expect(reached).toHaveLength(1)
    expect(reached[0]).toMatchObject({ t: 'BenchmarkReached' })
    expect((reached[0] as { benchmarkIds: string[] }).benchmarkIds).toContain(b1)
    expect(r.store.state().benchmarks.get(b1)?.reachedAt).not.toBeNull()
    const seg = a.patch.sessions?.[0]?.id as string
    const d = run(r, { t: 'session.delete', id: seg })
    expect(d.events.filter((e) => e.t === 'BenchmarkReached')).toEqual([])
    expect(r.store.state().benchmarks.get(b1)?.reachedAt).toBeNull()
    const again = run(r, { t: 'session.restore', id: seg })
    expect(again.events.filter((e) => e.t === 'BenchmarkReached')).toHaveLength(1)
  })

  it('creating an already reached benchmark is silent; limits and bounds answer errors', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    commit(r, math, 7200)
    const a = run(r, {
      t: 'benchmark.create',
      nodeId: math,
      label: ' late ',
      thresholdMin: 60,
      targetDate: '2026-02-01'
    })
    expect(a.events.filter((e) => e.t === 'BenchmarkReached')).toEqual([])
    expect(a.patch.benchmarks?.some((b) => b.reachedAt !== null)).toBe(true)
    const made = a.patch.benchmarks?.find((b) => b.label === 'late')
    expect(made?.creditedAtCreationSec).toBe(7200)
    const bad = (cmd: Parameters<typeof r.store.execute>[0]): string | undefined => {
      const x = r.store.execute(cmd)
      return x.ok ? undefined : x.code
    }
    expect(bad({ t: 'benchmark.create', nodeId: math, label: '  ', thresholdMin: 60 })).toBe(
      'INVALID_INPUT'
    )
    expect(bad({ t: 'benchmark.create', nodeId: math, label: 'x', thresholdMin: 0 })).toBe(
      'INVALID_INPUT'
    )
    expect(
      bad({
        t: 'benchmark.create',
        nodeId: math,
        label: 'x',
        thresholdMin: 60,
        targetDate: '2026-13-40'
      })
    ).toBe('INVALID_INPUT')
    expect(bad({ t: 'benchmark.update', id: 'zz' })).toBe('INVALID_INPUT')
    expect(bad({ t: 'benchmark.delete', id: 'zz' })).toBe('INVALID_INPUT')
    expect(bad({ t: 'benchmark.restore', id: 'zz' })).toBe('INVALID_INPUT')
    const id = made?.id as string
    expect(bad({ t: 'benchmark.update', id, label: '' })).toBe('INVALID_INPUT')
    expect(bad({ t: 'benchmark.update', id, targetDate: 'nope' })).toBe('INVALID_INPUT')
    expect(bad({ t: 'benchmark.update', id, thresholdMin: 9_999_999 })).toBe('INVALID_INPUT')
    expect(
      run(r, { t: 'benchmark.update', id, thresholdMin: 80, targetDate: null }).patch
        .benchmarks?.[0]
    ).toMatchObject({ thresholdMin: 80, targetDate: null })
    expect(bad({ t: 'benchmark.restore', id })).toBe('INVALID_INPUT') // live, nothing to restore
    for (let i = 0; i < 19; i++)
      run(r, { t: 'benchmark.create', nodeId: math, label: `n${i}`, thresholdMin: 100 + i })
    expect(bad({ t: 'benchmark.create', nodeId: math, label: 'over', thresholdMin: 500 })).toBe(
      'BENCHMARK_LIMIT'
    )
    run(r, { t: 'benchmark.delete', id })
    run(r, { t: 'benchmark.create', nodeId: math, label: 'again', thresholdMin: 500 })
    expect(bad({ t: 'benchmark.restore', id })).toBe('BENCHMARK_LIMIT')
  })

  it('emits NodeCompleted, DailyTargetMet, PracticeDayCompleted and RestToken events', () => {
    const r = rig()
    createAI(r)
    const ch3 = findNode(r, 'Chapter 3 exercises')
    const a = must(commit(r, ch3, 90 * 60))
    const types = a.events.map((e) => e.t)
    expect(types).toContain('SessionCommitted')
    expect(types).toContain('NodeCompleted')
    expect(types).toContain('DailyTargetMet')
    expect(types).toContain('PracticeDayCompleted')
    expect(a.summary).toMatchObject({
      addedSec: 5400,
      creditedSec: 5400,
      chain: { before: 0, after: 1 }
    })
    expect(a.summary?.path.map((p) => p.title)).toEqual([
      'Chapter 3 exercises',
      'Linear algebra',
      'Math',
      'AI'
    ])
    expect(a.summary?.day).toEqual({ beforeSec: 0, afterSec: 5400, targetMin: 30 })
    expect(a.summary?.plan).toBeNull()
    // Seven practiced days earn a token, then a missed day uses it.
    for (let d = 0; d < 6; d++) logDay(r, ch3, 20 * 60)
    const earned = r.events.filter((e) => e.t === 'RestToken')
    expect(earned).toEqual([{ t: 'RestToken', kind: 'earned', tokens: 1 }])
    r.ctx.advance(2 * 86_400_000)
    const used = must(commit(r, ch3, 20 * 60))
    expect(used.events).toContainEqual({ t: 'RestToken', kind: 'used', tokens: 0 })
  })

  it('two short sessions on the return day announce the spent token once', () => {
    const r = rig()
    createAI(r)
    const ch3 = findNode(r, 'Chapter 3 exercises')
    for (let d = 0; d < 7; d++) logDay(r, ch3, 20 * 60) // a token is earned on day 6
    r.ctx.advance(DAY) // miss a day
    const used = (a: Applied): number =>
      a.events.filter((e) => e.t === 'RestToken' && e.kind === 'used').length
    const counts = [1, 2, 3].map(() => {
      const a = must(commit(r, ch3, 5 * 60))
      r.ctx.advance(6 * 60_000)
      return used(a)
    })
    expect(counts.reduce((x, y) => x + y, 0)).toBe(1)
  })
})

describe('NodeCompleted and undo', () => {
  it('the Undo of a delete does not replay NodeCompleted', () => {
    const r = rig()
    createAI(r)
    const ch3 = findNode(r, 'Chapter 3 exercises')
    expect(must(commit(r, ch3, 90 * 60)).events.map((e) => e.t)).toContain('NodeCompleted')
    const del = run(r, {
      t: 'node.delete',
      id: ch3,
      mode: 'cascade',
      confirmTitle: 'Chapter 3 exercises'
    })
    const undo = run(r, del.undo as never)
    expect(undo.events.map((e) => e.t)).not.toContain('NodeCompleted')
  })
})

describe('settings, marks and validation', () => {
  it('settings.update validates, stamps and re-derives; a no-op changes nothing', () => {
    const r = rig()
    const v = r.store.version()
    expect(run(r, { t: 'settings.update', dailyTargetMin: 30 }).patch).toEqual({})
    expect(r.store.version()).toBe(v)
    const a = run(r, {
      t: 'settings.update',
      dayStartHour: 5,
      dailyTargetMin: 45,
      promptAfterHours: 2
    })
    expect(a.patch.settings).toMatchObject({
      dayStartHour: 5,
      dailyTargetMin: 45,
      promptAfterHours: 2,
      updatedBy: 'dev-a'
    })
    for (const bad of [
      { dayStartHour: 9 },
      { dailyTargetMin: 0 },
      { promptAfterHours: 99 },
      { dayStartHour: 1.5 }
    ] as const) {
      expect(r.store.execute({ t: 'settings.update', ...bad } as never)).toMatchObject({
        code: 'INVALID_INPUT'
      })
    }
  })

  it('meta.mark is grow-only and never touches rank marks', () => {
    const r = rig()
    expect(
      run(r, { t: 'meta.mark', key: 'seen:honest' }).patch.marks?.['seen:honest']
    ).toBeGreaterThan(0)
    expect(r.store.getMetrics().honestPageOpened).toBe(1)
    expect(run(r, { t: 'meta.mark', key: 'seen:honest' }).patch).toEqual({})
    expect(r.store.execute({ t: 'meta.mark', key: 'rankCelebrated:x' })).toMatchObject({
      code: 'INVALID_INPUT'
    })
    expect(r.store.execute({ t: 'meta.mark', key: '' })).toMatchObject({ code: 'INVALID_INPUT' })
  })

  it('mastery.create rejects an unknown template; blank and the limit behave', () => {
    const r = rig()
    expect(
      r.store.execute({ t: 'mastery.create', title: 'Zed', lang: 'en', templateId: 'nope' })
    ).toMatchObject({ code: 'INVALID_INPUT' })
    const blank = run(r, {
      t: 'mastery.create',
      title: 'Plain',
      lang: 'en',
      templateId: 'blank',
      color: '#fff',
      why: 'because'
    })
    expect(blank.patch.nodes).toHaveLength(1)
    expect(blank.patch.nodes?.[0]).toMatchObject({ note: 'because', color: '#fff' })
    const zh = run(r, { t: 'mastery.create', title: '人工智能', lang: 'zh-CN', templateId: 'ai' })
    expect(zh.patch.nodes?.some((n) => n.title === '数学' && n.origin === 'template')).toBe(true)
  })

  it('session.update: baseline edits stay silent, a non-baseline above 12 h is TOO_LONG', () => {
    const r = rig()
    createAI(r)
    const math = findNode(r, 'Math')
    const base = run(r, { t: 'session.addBaseline', nodeId: math, durationSec: 3600 }).patch
      .sessions?.[0]?.id as string
    const e = run(r, { t: 'session.update', id: base, durationSec: 20 * 3600 })
    expect(e.events.filter((x) => x.t === 'RankUp')).toEqual([])
    const sid = must(commit(r, math, 3600)).patch.sessions?.[0]?.id as string
    expect(r.store.execute({ t: 'session.update', id: sid, durationSec: 13 * 3600 })).toMatchObject(
      { code: 'TOO_LONG' }
    )
    expect(r.store.execute({ t: 'session.update', id: 'nope', durationSec: 100 })).toMatchObject({
      code: 'INVALID_INPUT'
    })
    const moved = run(r, { t: 'session.update', id: sid, startedAt: at('2026-01-01T10:00') })
    expect(moved.patch.sessions?.[0]?.source).toBe('manual')
  })
  it('a backfilled gap day then the open day announce the spent token once', () => {
    const r = rig()
    createAI(r)
    const ch3 = findNode(r, 'Chapter 3 exercises')
    for (let d = 0; d < 12; d++) logDay(r, ch3, 20 * 60) // days 1-12, two tokens earned
    r.ctx.advance(2 * DAY) // days 13 and 14 missed; now is day 15
    const used = (a: Applied): number =>
      a.events.filter((e) => e.t === 'RestToken' && e.kind === 'used').length
    const a = must(commit(r, ch3, 5 * 60))
    r.ctx.advance(6 * 60_000)
    const back = run(r, {
      t: 'session.addManual',
      nodeId: ch3,
      startedAt: at('2026-01-13T18:00'),
      durationSec: 1200
    })
    r.ctx.advance(20 * 60_000)
    const c = must(commit(r, ch3, 15 * 60))
    expect(used(a) + used(back) + used(c)).toBe(1)
  })
})
