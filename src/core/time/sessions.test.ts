import { describe, expect, it } from 'vitest'
import { SessionSchema } from '@shared/schema'
import { RULES } from '@shared/constants'
import type { Rules } from '@shared/constants'
import type { CommittedSegment } from '@shared/contract'
import { at, emptyDocState, makeCtx, node, session } from '@shared/testing'
import type { DocState, Session } from '@shared/types'
import type { TestCtx } from '@shared/testing'
import { creditedDays } from './credit'
import {
  addBaseline,
  addManual,
  commitTimerSegment,
  deleteSession,
  editSession,
  restoreSession
} from './sessions'

const NOW = at('2026-03-10T12:00')
const ctx = (over: Parameters<typeof makeCtx>[0] = {}): TestCtx => makeCtx({ now: NOW, ...over })

function world(sessions: Session[] = []): DocState {
  const st = emptyDocState()
  for (const n of [
    node({ id: 'm1', parentId: null }),
    node({ id: 'n1', parentId: 'm1' }),
    node({ id: 'n2', parentId: 'm1' }),
    node({ id: 'dead', parentId: 'm1', deletedAt: 5 }),
    node({ id: 'arch', parentId: 'm1', archivedAt: 5 }),
    node({ id: 'under', parentId: 'arch' })
  ])
    st.nodes.set(n.id, n)
  for (const s of sessions) st.sessions.set(s.id, s)
  return st
}
const man = (id: string, start: string, min: number, over: Partial<Session> = {}): Session =>
  session({ id, source: 'manual', startedAt: at(start), durationSec: min * 60, ...over })
const manual = (st: DocState, c: Ctx0, startedAt: number, durationSec: number, extra = {}) =>
  addManual(st, c, { nodeId: 'n1', startedAt, durationSec, ...extra })
type Ctx0 = TestCtx
const val = <T>(r: { ok: true; value: T } | { ok: false; code: string }): T => {
  if (!r.ok) throw new Error(`expected ok, got ${r.code}`)
  return r.value
}
const code = (r: { ok: boolean; code?: string }): string | undefined => (r.ok ? undefined : r.code)

describe('SES-01 bounds', () => {
  it('an entry ending 61 s ahead is FUTURE, 60 s ahead is allowed', () => {
    const c = ctx()
    expect(code(manual(world(), c, NOW + 61_000 - 3600_000, 3600))).toBe('FUTURE')
    expect(manual(world(), c, NOW + 60_000 - 3600_000, 3600).ok).toBe(true)
  })
  it('59 s is TOO_SHORT, 60 s is fine, 43,201 s is TOO_LONG, 43,200 s is fine', () => {
    const c = ctx()
    const start = NOW - 20 * 3600_000
    expect(code(manual(world(), c, start, 59))).toBe('TOO_SHORT')
    expect(manual(world(), c, start, 60).ok).toBe(true)
    expect(code(manual(world(), c, start, 43_201))).toBe('TOO_LONG')
    expect(manual(world(), c, start, 43_200).ok).toBe(true)
  })
  it('milliseconds are truncated and bad numbers or dates are rejected', () => {
    const c = ctx()
    const s = val(manual(world(), c, at('2026-03-10T09:00') + 999, 600.9))
    expect(s.startedAt).toBe(at('2026-03-10T09:00'))
    expect(s.durationSec).toBe(600)
    expect(code(manual(world(), c, Number.NaN, 600))).toBe('INVALID_INPUT')
    expect(code(manual(world(), c, at('1999-12-31T00:00'), 600))).toBe('INVALID_INPUT')
  })
  it('a new session carries ids, stamps, offset and defaults', () => {
    const c = ctx({ tz: 330 })
    const s = val(manual(world(), c, at('2026-03-10T09:00'), 600, { note: 'hi' }))
    expect(s).toMatchObject({
      id: 'id-1',
      nodeId: 'n1',
      source: 'manual',
      credit: 'full',
      note: 'hi',
      runId: null,
      tzOffsetMin: 330,
      updatedBy: 'dev-test',
      deletedAt: null,
      flags: {}
    })
    expect(s.createdAt).toBe(s.updatedAt)
  })
  it('refuses a deleted or archived node (also by inheritance) and a missing one', () => {
    const c = ctx()
    const at9 = at('2026-03-10T09:00')
    for (const [n, e] of [
      ['dead', 'NODE_DELETED'],
      ['arch', 'NODE_ARCHIVED'],
      ['under', 'NODE_ARCHIVED'],
      ['zzz', 'NODE_DELETED']
    ])
      expect(code(addManual(world(), c, { nodeId: n, startedAt: at9, durationSec: 600 }))).toBe(e)
  })
})

describe('SES-02 credit window', () => {
  it('ended 71 h ago is full, 73 h ago is progress', () => {
    const c = ctx()
    const h = 3600_000
    expect(val(manual(world(), c, NOW - 71 * h - 3600_000, 3600)).credit).toBe('full')
    expect(val(manual(world(), c, NOW - 73 * h - 3600_000, 3600)).credit).toBe('progress')
  })
  it('RULES.credit variants: null window, timer only, smaller max', () => {
    const c = ctx()
    const old = NOW - 500 * 3600_000
    const rules = (credit: Rules['credit']): { rules: Rules } => ({ rules: { ...RULES, credit } })
    expect(
      val(
        addManual(
          world(),
          c,
          { nodeId: 'n1', startedAt: old, durationSec: 600 },
          rules({ manualWindowH: null, manualMaxH: 12 })
        )
      ).credit
    ).toBe('full')
    expect(
      val(
        addManual(
          world(),
          c,
          { nodeId: 'n1', startedAt: NOW - 3600_000, durationSec: 600 },
          rules({ manualWindowH: 0, manualMaxH: 12 })
        )
      ).credit
    ).toBe('progress')
    const small = rules({ manualWindowH: 72, manualMaxH: 2 })
    expect(
      val(
        addManual(
          world(),
          c,
          { nodeId: 'n1', startedAt: NOW - 5 * 3600_000, durationSec: 3 * 3600 },
          small
        )
      ).credit
    ).toBe('progress')
    expect(
      addManual(
        world(),
        c,
        { nodeId: 'n1', startedAt: NOW - 5 * 3600_000, durationSec: 2 * 3600 },
        small
      ).ok
    ).toBe(true)
  })
  it('a skewed clock makes a manual entry progress with the clockSkew flag', () => {
    const c = ctx()
    c.setClockSkewed(true)
    const s = val(manual(world(), c, NOW - 7200_000, 600))
    expect(s.credit).toBe('progress')
    expect(s.flags.clockSkew).toBe(true)
  })
})

describe('SES-03 overlap', () => {
  const st = (): DocState => world([man('a', '2026-03-10T10:00', 60)])
  it('touching is allowed, overlapping is OVERLAP', () => {
    const c = ctx()
    expect(manual(st(), c, at('2026-03-10T11:00'), 3600).ok).toBe(true)
    expect(manual(st(), c, at('2026-03-10T09:00'), 3600).ok).toBe(true)
    expect(code(manual(st(), c, at('2026-03-10T10:30'), 3600))).toBe('OVERLAP')
    expect(code(manual(st(), c, at('2026-03-10T09:30'), 3600))).toBe('OVERLAP')
  })
  it('overlap is checked across nodes, ignores tombstones', () => {
    const c = ctx()
    const s = world([
      man('a', '2026-03-10T10:00', 60, { nodeId: 'n2' }),
      man('b', '2026-03-10T08:00', 60, { deletedAt: 9 })
    ])
    expect(code(manual(s, c, at('2026-03-10T10:30'), 600))).toBe('OVERLAP')
    expect(manual(s, c, at('2026-03-10T08:10'), 600).ok).toBe(true)
  })
  it('TMR-09 a manual entry overlapping the reserved running interval is OVERLAP', () => {
    const c = ctx()
    const reserved = { startedAt: at('2026-03-10T11:00'), endedAt: at('2026-03-10T11:40') }
    const base = world()
    expect(code(manual(base, c, at('2026-03-10T11:30'), 1800, { reserved }))).toBe('OVERLAP')
    expect(code(manual(base, c, at('2026-03-10T10:30'), 3600, { reserved }))).toBe('OVERLAP')
    expect(manual(base, c, at('2026-03-10T10:00'), 3600, { reserved }).ok).toBe(true)
    expect(manual(base, c, at('2026-03-10T11:40'), 1200, { reserved }).ok).toBe(true)
  })
})

describe('SES-04 baseline', () => {
  it('skips overlap checks, is progress only and absent from day stats', () => {
    const c = ctx()
    const b = val(addBaseline(world(), c, { nodeId: 'n1', durationSec: 3_600_000 }))
    expect(b).toMatchObject({ source: 'baseline', credit: 'progress', durationSec: 3_600_000 })
    const st = world([b])
    expect(manual(st, c, b.startedAt - 3600_000, 1800).ok).toBe(true)
    expect(creditedDays(st, { dsh: 4, nowMs: NOW }).size).toBe(0)
  })
  it('refuses short, too long and archived nodes', () => {
    const c = ctx()
    expect(code(addBaseline(world(), c, { nodeId: 'n1', durationSec: 59 }))).toBe('TOO_SHORT')
    expect(code(addBaseline(world(), c, { nodeId: 'n1', durationSec: 36_000_001 }))).toBe(
      'TOO_LONG'
    )
    expect(code(addBaseline(world(), c, { nodeId: 'n1', durationSec: Number.NaN }))).toBe(
      'INVALID_INPUT'
    )
    expect(code(addBaseline(world(), c, { nodeId: 'arch', durationSec: 600 }))).toBe(
      'NODE_ARCHIVED'
    )
  })
})

describe('SES-05 edit', () => {
  const base = (): DocState => world([man('a', '2026-03-10T10:00', 60)])
  it('a note or node edit keeps credit and time', () => {
    const c = ctx()
    const s = val(editSession(base(), c, { id: 'a', note: 'x', nodeId: 'n2' }))
    expect(s).toMatchObject({
      note: 'x',
      nodeId: 'n2',
      credit: 'full',
      source: 'manual',
      startedAt: at('2026-03-10T10:00')
    })
    expect(s.flags.edited).toBe(true)
  })
  it('a shrink keeps credit and the source', () => {
    const c = ctx()
    const old = val(
      editSession(
        world([
          session({
            id: 't',
            source: 'timer',
            startedAt: at('2026-03-10T10:00'),
            durationSec: 3600
          })
        ]),
        c,
        { id: 't', startedAt: at('2026-03-10T10:10'), durationSec: 1200 }
      )
    )
    expect(old).toMatchObject({ source: 'timer', credit: 'full', durationSec: 1200 })
  })
  it('an extension is reclassified as manual at now (here: outside the window, progress)', () => {
    const c = ctx()
    const s = world([
      session({
        id: 't',
        source: 'timer',
        startedAt: at('2026-03-01T10:00'),
        durationSec: 3600,
        runId: 'r'
      })
    ])
    const e = val(editSession(s, c, { id: 't', durationSec: 7200 }))
    expect(e).toMatchObject({
      source: 'manual',
      credit: 'progress',
      runId: null,
      durationSec: 7200
    })
    const near = world([
      session({ id: 't', source: 'timer', startedAt: at('2026-03-10T10:00'), durationSec: 1800 })
    ])
    expect(val(editSession(near, c, { id: 't', durationSec: 3600 }))).toMatchObject({
      source: 'manual',
      credit: 'full'
    })
  })
  it('moving the start keeps the stored offset; an import stays progress', () => {
    const c = ctx({ tz: (t) => (t < at('2026-03-10T09:00') ? 60 : 120) })
    const s = world([man('a', '2026-03-10T10:00', 60, { tzOffsetMin: 60 })])
    expect(val(editSession(s, c, { id: 'a', startedAt: at('2026-03-10T08:00') })).tzOffsetMin).toBe(
      60
    )
    expect(val(editSession(s, c, { id: 'a', startedAt: at('2026-03-10T09:30') })).tzOffsetMin).toBe(
      60
    )
    const imp = world([
      session({
        id: 'i',
        source: 'import',
        credit: 'progress',
        startedAt: at('2026-03-10T10:00'),
        durationSec: 600
      })
    ])
    expect(val(editSession(imp, c, { id: 'i', durationSec: 1200 }))).toMatchObject({
      source: 'import',
      credit: 'progress'
    })
  })
  it('an edit after travel keeps the stored zone and day assignment', () => {
    const c = ctx({ tz: () => 480 })
    const s = world([man('a', '2026-03-10T10:00', 60, { tzOffsetMin: -300 })])
    const e = val(editSession(s, c, { id: 'a', startedAt: at('2026-03-10T09:00') }))
    expect(e.tzOffsetMin).toBe(-300)
    expect(
      val(editSession(s, c, { id: 'a', startedAt: at('2026-03-10T09:00'), tzOffsetMin: 480 }))
        .tzOffsetMin
    ).toBe(480)
  })
  it('a skewed clock makes a reclassified edit progress', () => {
    const c = ctx()
    c.setClockSkewed(true)
    const s = val(editSession(base(), c, { id: 'a', durationSec: 7200 }))
    expect(s.credit).toBe('progress')
  })
  it('revalidates: overlap, future, short, long, reserved, missing, dead node', () => {
    const c = ctx()
    const s = world([man('a', '2026-03-10T10:00', 60), man('b', '2026-03-10T11:00', 60)])
    expect(code(editSession(s, c, { id: 'a', durationSec: 4000 }))).toBe('OVERLAP')
    expect(code(editSession(s, c, { id: 'a', startedAt: NOW, durationSec: 3600 }))).toBe('FUTURE')
    expect(code(editSession(s, c, { id: 'a', durationSec: 10 }))).toBe('TOO_SHORT')
    expect(
      code(editSession(s, c, { id: 'a', startedAt: at('2026-03-09T00:00'), durationSec: 50_000 }))
    ).toBe('TOO_LONG')
    expect(
      code(
        editSession(s, c, {
          id: 'a',
          durationSec: 3000,
          reserved: { startedAt: at('2026-03-10T10:30'), endedAt: at('2026-03-10T10:40') }
        })
      )
    ).toBe('OVERLAP')
    expect(code(editSession(s, c, { id: 'zzz', note: 'x' }))).toBe('INVALID_INPUT')
    expect(code(editSession(s, c, { id: 'a', nodeId: 'dead' }))).toBe('NODE_DELETED')
    expect(code(editSession(s, c, { id: 'a', nodeId: 'arch' }))).toBe('NODE_ARCHIVED')
    expect(editSession(s, c, { id: 'a', durationSec: 3000 }).ok).toBe(true)
  })
  it('editing a baseline changes its amount but never its start', () => {
    const c = ctx()
    const b = val(addBaseline(world(), c, { nodeId: 'n1', durationSec: 3600 }))
    const s = world([b])
    expect(val(editSession(s, c, { id: b.id, durationSec: 7200 })).durationSec).toBe(7200)
    expect(code(editSession(s, c, { id: b.id, startedAt: b.startedAt - 1000 }))).toBe(
      'INVALID_INPUT'
    )
    expect(code(editSession(s, c, { id: b.id, durationSec: 10 }))).toBe('TOO_SHORT')
    expect(code(editSession(s, c, { id: b.id, durationSec: 36_000_001 }))).toBe('TOO_LONG')
    expect(code(editSession(s, c, { id: b.id, durationSec: Number.NaN }))).toBe('INVALID_INPUT')
  })
})

describe('SES-07 delete and restore', () => {
  it('a tombstone excludes the session from day stats; restore revives it', () => {
    const c = ctx()
    const a = man('a', '2026-03-10T10:00', 60)
    const st = world([a])
    const del = val(deleteSession(st, c, 'a'))
    expect(del.deletedAt).not.toBeNull()
    expect(del.updatedAt).toBe(del.deletedAt)
    st.sessions.set('a', del)
    expect(creditedDays(st, { dsh: 4, nowMs: NOW }).size).toBe(0)
    expect(code(deleteSession(st, c, 'a'))).toBe('INVALID_INPUT')
    const back = val(restoreSession(st, c, 'a'))
    expect(back.deletedAt).toBeNull()
    expect(code(restoreSession(world([a]), c, 'a'))).toBe('INVALID_INPUT')
  })
  it('restoring onto a tombstoned node gives NODE_DELETED; an overlap gives OVERLAP', () => {
    const c = ctx()
    const gone = man('a', '2026-03-10T10:00', 60, { nodeId: 'dead', deletedAt: 9 })
    expect(code(restoreSession(world([gone]), c, 'a'))).toBe('NODE_DELETED')
    const del = man('a', '2026-03-10T10:00', 60, { deletedAt: 9 })
    const other = man('b', '2026-03-10T10:30', 60)
    expect(code(restoreSession(world([del, other]), c, 'a'))).toBe('OVERLAP')
    expect(
      code(
        restoreSession(world([del]), c, 'a', {
          reserved: { startedAt: at('2026-03-10T10:10'), endedAt: at('2026-03-10T10:20') }
        })
      )
    ).toBe('OVERLAP')
    const prog = { ...del, credit: 'progress' as const }
    expect(code(restoreSession(world([prog, other]), c, 'a'))).toBe('OVERLAP')
    const kept = { ...prog, source: 'timer' as const, flags: { overlap: true as const } }
    expect(restoreSession(world([kept, other]), c, 'a').ok).toBe(true)
  })
  it('moving a session to a tombstoned node gives NODE_DELETED', () => {
    expect(
      code(
        editSession(world([man('a', '2026-03-10T10:00', 60)]), ctx(), { id: 'a', nodeId: 'dead' })
      )
    ).toBe('NODE_DELETED')
  })
})

describe('SES-08 day cap', () => {
  it('20 h credited in one day (merged devices) count 57,600 s', () => {
    const a = session({ id: 'a', startedAt: at('2026-03-09T00:00'), durationSec: 43_200 })
    const b = session({
      id: 'b',
      startedAt: at('2026-03-09T06:00'),
      durationSec: 28_800,
      updatedBy: 'other'
    })
    const st = world([a, b])
    expect(creditedDays(st, { dsh: 0, nowMs: NOW }).get('2026-03-09')?.sec).toBe(57_600)
    expect(a.durationSec + b.durationSec).toBe(72_000)
  })
})

describe('timer commit (TMR-09 and the 5 s floor)', () => {
  const seg = (over: Partial<CommittedSegment> = {}): CommittedSegment => ({
    segmentId: 'seg-1',
    runId: 'run-1',
    nodeId: 'n1',
    startedAt: at('2026-03-10T10:00') + 400,
    durationSec: 1800,
    tzOffsetMin: 60,
    flags: {},
    ...over
  })
  it('drops timer-only flags such as gap so the session stays schema-valid', () => {
    const flags = { gap: true } as unknown as CommittedSegment['flags']
    const s = val(commitTimerSegment(world(), ctx(), seg({ flags })))
    expect(s.flags).not.toHaveProperty('gap')
    expect(SessionSchema.safeParse(s).success).toBe(true)
  })
  it('creates a full timer session keyed by the segment id', () => {
    const s = val(commitTimerSegment(world(), ctx(), seg({ flags: { recovered: true } })))
    expect(s).toMatchObject({
      id: 'seg-1',
      source: 'timer',
      credit: 'full',
      runId: 'run-1',
      tzOffsetMin: 60,
      startedAt: at('2026-03-10T10:00'),
      flags: { recovered: true }
    })
  })
  it('is idempotent: a committed segment id returns the stored session', () => {
    const first = val(commitTimerSegment(world(), ctx(), seg()))
    expect(val(commitTimerSegment(world([first]), ctx(), seg()))).toBe(first)
  })
  it('drops segments under 5 s and keeps 5 s', () => {
    expect(code(commitTimerSegment(world(), ctx(), seg({ durationSec: 4 })))).toBe('TOO_SHORT')
    expect(commitTimerSegment(world(), ctx(), seg({ durationSec: 5 })).ok).toBe(true)
  })
  it('a commit overlapping a merged session is kept as progress with flags.overlap', () => {
    const merged = man('m', '2026-03-10T10:10', 60, { updatedBy: 'other' })
    const s = val(commitTimerSegment(world([merged]), ctx(), seg()))
    expect(s).toMatchObject({ credit: 'progress', durationSec: 1800 })
    expect(s.flags.overlap).toBe(true)
  })
  it('a commit starting more than 5 minutes ahead is progress; a skewed clock too', () => {
    const c = ctx()
    expect(val(commitTimerSegment(world(), c, seg({ startedAt: NOW + 6 * 60_000 }))).credit).toBe(
      'progress'
    )
    expect(val(commitTimerSegment(world(), c, seg({ startedAt: NOW + 4 * 60_000 }))).credit).toBe(
      'full'
    )
    c.setClockSkewed(true)
    const s = val(commitTimerSegment(world(), c, seg()))
    expect(s).toMatchObject({ credit: 'progress' })
    expect(s.flags.clockSkew).toBe(true)
  })
  it('caps at 12 h with autoCapped, and refuses a dead node or bad numbers', () => {
    const s = val(commitTimerSegment(world(), ctx(), seg({ durationSec: 50_000 })))
    expect(s.durationSec).toBe(43_200)
    expect(s.flags.autoCapped).toBe(true)
    expect(code(commitTimerSegment(world(), ctx(), seg({ nodeId: 'dead' })))).toBe('NODE_DELETED')
    expect(code(commitTimerSegment(world(), ctx(), seg({ durationSec: Number.NaN })))).toBe(
      'INVALID_INPUT'
    )
  })
  it('a commit onto an archived node is still kept (time is never dropped)', () => {
    expect(commitTimerSegment(world(), ctx(), seg({ nodeId: 'arch' })).ok).toBe(true)
  })
})
