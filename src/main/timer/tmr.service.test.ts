import { describe, expect, it } from 'vitest'
import { HEARTBEAT_SEC, MAX_SEGMENT_SEC } from '@shared/constants'
import { err, ok, type Result } from '@shared/result'
import { createHarness, TIMER_PATH } from './testing'
import { parseTimerFile } from './file'
import { TIMER_MESSAGE_KEYS, TIMER_MESSAGE_KEY_LIST } from './keys'

const start = { t: 'timer.start', nodeId: 'n1', mode: 'stopwatch' } as const
const file = async (h: ReturnType<typeof createHarness>) =>
  parseTimerFile(await h.fs.readFile(TIMER_PATH))

describe('TMR-01 start persists first', () => {
  it('has timer.json on disk when the start reply arrives, ticks only while running', async () => {
    const h = createHarness()
    expect(h.intervals).toBe(0)
    expect(h.blockers).toBe(0)
    const r = await h.svc.handle(start)
    expect(r.ok && r.value.timer.kind).toBe('running')
    expect(h.logs).toEqual([])
    expect((await file(h))?.kind).toBe('running')
    expect(h.intervals).toBe(1)
    expect(h.blockers).toBe(1)
    await h.svc.handle({ t: 'timer.stop' })
    expect(h.intervals).toBe(0)
    expect(h.blockers).toBe(0)
    expect((await file(h))?.kind).toBe('idle')
  })

  it('writes a heartbeat every 15 s and updates title and badge', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(HEARTBEAT_SEC - 1)
    await h.svc.flush()
    expect((await file(h))?.kind === 'running' && (await file(h))).toMatchObject({ elapsedMs: 0 })
    h.tickN(1)
    await h.svc.flush()
    const f = await file(h)
    expect(f?.kind === 'running' && f.elapsedMs).toBe(HEARTBEAT_SEC * 1000)
    expect(h.titles[0]).toBe('0:00')
    expect(h.badges.at(-1)).toBe('0')
    h.tickN(60)
    expect(h.titles.at(-1)).toBe('0:01')
    expect(h.badges.at(-1)).toBe('1')
  })
})

describe('TMR-02 recovery', () => {
  it('commits a killed running file once and is idempotent over relaunches', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(HEARTBEAT_SEC + 1) // heartbeat at 15 s, then killed at 16 s
    await h.svc.flush()
    const relaunch = h.make()
    await relaunch.recover()
    expect(h.commits).toHaveLength(1)
    const seg = h.commits[0]?.seg
    expect(seg?.flags).toEqual({ recovered: true })
    expect(seg?.durationSec).toBe(HEARTBEAT_SEC)
    expect(relaunch.view().kind).toBe('idle')
    expect(h.notices).toContain('recovered')
    expect(h.notes.at(-1)?.titleKey).toBe(TIMER_MESSAGE_KEYS.recovered.titleKey)
    const again = h.make()
    await again.recover()
    expect(h.commits).toHaveLength(1)
  })

  it('announces nothing when the recovered run was under the segment floor', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(2)
    await h.svc.flush()
    await h.fs.writeFile(
      TIMER_PATH,
      new TextEncoder().encode(
        JSON.stringify({
          ...JSON.parse(new TextDecoder().decode(await h.fs.readFile(TIMER_PATH))),
          elapsedMs: 3000
        })
      )
    )
    await h.make().recover()
    expect(h.commits).toHaveLength(0)
    expect(h.notices).not.toContain('recovered')
    expect(h.notes).toHaveLength(0)
  })

  it('treats a missing or corrupt timer.json as idle', async () => {
    const h = createHarness()
    await h.svc.recover()
    await h.fs.mkdir('/ud')
    await h.fs.writeFile(TIMER_PATH, new TextEncoder().encode('{nope'))
    await h.make().recover()
    expect(h.commits).toHaveLength(0)
  })
})

describe('TMR-05 suspend', () => {
  it('ends the segment at suspend, pauses as sleep, notifies on resume', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(30)
    h.suspend()
    expect(h.commits).toHaveLength(1)
    expect(h.commits[0]?.seg.durationSec).toBe(30)
    expect(h.svc.view()).toMatchObject({ kind: 'paused', pausedReason: 'sleep' })
    expect(h.intervals).toBe(0)
    h.clock.advance(3600_000)
    h.resume()
    expect(h.notices).toContain('slept')
    const r = await h.svc.handle({ t: 'timer.resume' })
    expect(r.ok && r.value.timer.kind).toBe('running')
  })
})

describe('TMR-06 gap', () => {
  it('a 200 s stall pauses as gap and counts nothing for the gap', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(10)
    h.clock.advance(200_000)
    h.tickN(1)
    expect(h.svc.view()).toMatchObject({ kind: 'paused', pausedReason: 'gap' })
    expect(h.commits[0]?.seg.flags.gap).toBe(true)
    expect(h.commits[0]?.seg.durationSec).toBe(10)
  })
})

describe('TMR-07 forgotten timer', () => {
  it('prompts, keeps, and commits to the prompt on no answer', async () => {
    const h = createHarness()
    await h.svc.handle(start, { promptAfterSec: 60 })
    h.tickN(59)
    expect(h.notes).toHaveLength(0)
    h.tickN(1)
    expect(h.notes.at(-1)?.titleKey).toBe(TIMER_MESSAGE_KEYS.prompt.titleKey)
    expect(h.svc.view()).toMatchObject({ kind: 'running', promptDue: true })
    const kept = await h.svc.handle({ t: 'timer.answerPrompt', action: 'keep' })
    expect(kept.ok && kept.value.timer).toMatchObject({ promptDue: false })
    // second round: ignore the prompt after the next hour
    h.tickN(3600)
    expect(h.svc.view()).toMatchObject({ promptDue: true })
    h.tickN(600)
    expect(h.svc.view().kind).toBe('idle')
    await h.svc.flush()
    expect(h.notices).toContain('missingTime')
    expect(h.commits.at(-1)?.seg.durationSec).toBe(60 + 3600)
  })

  it('hard-caps a segment at 12 h with autoCapped and goes idle', async () => {
    const h = createHarness()
    await h.svc.handle(start, { promptAfterSec: 13 * 3600 })
    h.tickN(MAX_SEGMENT_SEC)
    expect(h.svc.view().kind).toBe('idle')
    expect(h.commits).toHaveLength(1)
    expect(h.commits[0]?.seg.durationSec).toBe(MAX_SEGMENT_SEC)
    expect(h.commits[0]?.seg.flags.autoCapped).toBe(true)
    expect(h.intervals).toBe(0)
    expect(h.blockers).toBe(0)
  })

  it('rejects an answer without an open prompt', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    const r = await h.svc.handle({ t: 'timer.answerPrompt', action: 'stop' })
    expect(r).toMatchObject({ ok: false, code: 'TIMER_STATE' })
  })

  it('chimes a countdown through the notification port', async () => {
    const h = createHarness()
    await h.svc.handle({ t: 'timer.start', nodeId: 'n1', mode: 'countdown', targetSec: 10 })
    h.tickN(10)
    expect(h.notes.at(-1)?.titleKey).toBe(TIMER_MESSAGE_KEYS.chime.titleKey)
  })
})

describe('commands and guards', () => {
  it('start while running commits the old segment first, in one reply', async () => {
    const h = createHarness()
    const a = await h.svc.handle(start)
    h.tickN(20)
    const b = await h.svc.handle({ t: 'timer.start', nodeId: 'n2', mode: 'stopwatch' })
    expect(b.ok).toBe(true)
    if (!b.ok || !a.ok) return
    expect(b.value.committed).toHaveLength(1)
    expect(b.value.committed[0]).toMatchObject({ nodeId: 'n1', durationSec: 20 })
    expect(b.value.timer).toMatchObject({ kind: 'running', nodeId: 'n2' })
    expect(b.value.timer.kind === 'running' && b.value.timer.runId).not.toBe(
      a.value.timer.kind === 'running' && a.value.timer.runId
    )
    expect(h.intervals).toBe(1)
  })

  it('NODE_ARCHIVED through the guard leaves a running timer untouched', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.flags.archived.add('n2')
    const r = await h.svc.handle({ t: 'timer.start', nodeId: 'n2', mode: 'stopwatch' })
    expect(r).toMatchObject({ ok: false, code: 'NODE_ARCHIVED' })
    expect(h.svc.view()).toMatchObject({ kind: 'running', nodeId: 'n1' })
    expect(h.commits).toHaveLength(0)
  })

  it('NODE_ARCHIVED blocks resume of a paused timer', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(10)
    await h.svc.handle({ t: 'timer.pause' })
    h.flags.archived.add('n1')
    expect(await h.svc.handle({ t: 'timer.resume' })).toMatchObject({ code: 'NODE_ARCHIVED' })
  })

  it('rejects commands in the wrong state and a countdown without a target', async () => {
    const h = createHarness()
    for (const t of ['timer.pause', 'timer.resume', 'timer.stop'] as const) {
      expect(await h.svc.handle({ t })).toMatchObject({ ok: false, code: 'TIMER_STATE' })
    }
    expect(await h.svc.handle({ t: 'timer.start', nodeId: 'n1', mode: 'countdown' })).toMatchObject(
      { code: 'INVALID_INPUT' }
    )
  })

  it('stop under 5 s commits nothing; reservedInterval follows the run', async () => {
    const h = createHarness()
    expect(h.svc.reservedInterval()).toBeNull()
    await h.svc.handle(start)
    expect(h.svc.reservedInterval()).toEqual({ startedAt: h.clock.wallNow() })
    h.tickN(3)
    const r = await h.svc.handle({ t: 'timer.stop' })
    expect(r.ok && r.value.committed).toEqual([])
    expect(h.svc.reservedInterval()).toBeNull()
  })

  it('stops a paused timer without a commit', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(10)
    await h.svc.handle({ t: 'timer.pause' })
    const r = await h.svc.handle({ t: 'timer.stop' })
    expect(r.ok && r.value.timer.kind).toBe('idle')
    expect(h.commits).toHaveLength(1)
  })
})

describe('clock skew flagging', () => {
  it('passes the skew state to the commit and tells the player once per start', async () => {
    const h = createHarness()
    h.flags.skewed = true
    await h.svc.handle(start)
    h.tickN(10)
    await h.svc.handle({ t: 'timer.stop' })
    expect(h.commits[0]?.info.clockSkewed).toBe(true)
    expect(h.notices.filter((n) => n === 'clockSkew')).toHaveLength(1)
    expect(h.notes[0]?.titleKey).toBe(TIMER_MESSAGE_KEYS.clockSkew.titleKey)
  })

  it('does not flag a healthy clock', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(10)
    await h.svc.handle({ t: 'timer.stop' })
    expect(h.commits[0]?.info.clockSkewed).toBe(false)
    expect(h.notices).not.toContain('clockSkew')
  })
})

describe('message keys', () => {
  it('lists every title and body key once', () => {
    expect(TIMER_MESSAGE_KEY_LIST).toHaveLength(12)
    expect(new Set(TIMER_MESSAGE_KEY_LIST).size).toBe(12)
  })
})

describe('concurrent and failing replies', () => {
  it('keeps each overlapping handle call its own commit list', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(30)
    const a = h.svc.handle({ t: 'timer.pause' })
    const b = h.svc.handle({ t: 'timer.pause' })
    const ra = await a
    const rb = await b
    expect(rb).toMatchObject({ ok: false, code: 'TIMER_STATE' })
    expect(ra.ok && ra.value.committed).toHaveLength(1)
    expect(ra.ok && ra.value.committed[0]?.durationSec).toBe(30)
  })

  it('answers STORAGE and keeps timer.json when the commit port errs or throws', async () => {
    for (const bad of [
      () => Promise.resolve(err('STORAGE')),
      () => {
        throw new Error('boom')
      }
    ]) {
      const h = createHarness()
      await h.svc.handle(start)
      h.tickN(30)
      h.setCommit(bad)
      const r = await h.svc.handle({ t: 'timer.stop' })
      expect(r).toMatchObject({ ok: false, code: 'STORAGE' })
      expect((await file(h))?.kind).toBe('running')
      h.setCommit(() => Promise.resolve(ok(undefined)))
      const relaunch = h.make()
      await relaunch.recover()
      expect((await file(h))?.kind).toBe('idle')
    }
  })

  it('answers STORAGE and holds onView when the timer.json write fails', async () => {
    const h = createHarness()
    const views: string[] = []
    h.hooks.onView = (v) => views.push(v.kind)
    h.fs.failNext('rename', 'ENOSPC')
    const r = await h.svc.handle(start)
    expect(r).toMatchObject({ ok: false, code: 'STORAGE' })
    expect(views).toEqual([])
    const ok2 = await h.svc.handle({ t: 'timer.pause' })
    expect(ok2.ok).toBe(true)
    expect(views).toEqual(['paused'])
  })
  it('start while running with a failing commit refuses the start and keeps n1 recoverable', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(1800)
    let up = false
    h.setCommit(() => Promise.resolve(up ? ok(undefined) : err('STORAGE')))
    const r = await h.svc.handle({ ...start, nodeId: 'n2' })
    expect(r).toMatchObject({ ok: false, code: 'STORAGE' })
    expect(h.svc.view().kind).toBe('idle')
    // n1's 30 min segment must still be recoverable from disk.
    expect(await file(h)).toMatchObject({ kind: 'running', nodeId: 'n1' })
    expect(h.retryLoops).toBe(1)
    h.commits.length = 0
    up = true
    h.retryTick()
    await h.svc.flush()
    expect(h.commits.map((c) => c.seg.nodeId)).toEqual(['n1'])
    expect(h.commits[0]?.seg.durationSec).toBe(1800)
    expect(h.retryLoops).toBe(0)
    expect(await file(h)).toMatchObject({ kind: 'idle' })
  })

  it('keeps timer.json when recovery commit answers READONLY', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(HEARTBEAT_SEC + 1)
    await h.svc.flush()
    h.setCommit(() => Promise.resolve(err('READONLY')))
    await h.make().recover()
    expect(await file(h)).toMatchObject({ kind: 'running', nodeId: 'n1' })
  })

  it('drops a segment the store rejects for good instead of retrying forever', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(60)
    h.setCommit(() => Promise.resolve(err('NODE_DELETED')))
    const stopped = await h.svc.handle({ t: 'timer.stop' })
    expect(stopped.ok && stopped.value.committed).toEqual([])
    expect(h.retryLoops).toBe(0)
    const r = await h.svc.handle({ ...start, nodeId: 'n2' })
    expect(r.ok).toBe(true)
    expect(await file(h)).toMatchObject({ kind: 'running', nodeId: 'n2' })
  })

  it('sends the recovered notice once a failed recovery commit lands on retry', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(HEARTBEAT_SEC + 1)
    await h.svc.flush()
    let up = false
    h.setCommit(() => Promise.resolve(up ? ok(undefined) : err('STORAGE')))
    const relaunch = h.make()
    await relaunch.recover()
    expect(h.notices).not.toContain('recovered')
    up = true
    h.retryTick()
    await relaunch.flush()
    expect(h.notices).toContain('recovered')
  })

  it('refuses start and resume while a commit is still pending', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(60)
    h.setCommit(() => Promise.resolve(err('STORAGE')))
    await h.svc.handle({ t: 'timer.stop' })
    const r = await h.svc.handle({ ...start, nodeId: 'n2' })
    expect(r).toMatchObject({ ok: false, code: 'STORAGE' })
    expect(h.svc.view().kind).toBe('idle')
  })

  it('reports a failed durable write outside handle() to the UI', async () => {
    const h = createHarness()
    const views: string[] = []
    await h.svc.handle(start)
    h.hooks.onView = (v) => views.push(v.kind)
    h.fs.failNext('rename', 'ENOSPC')
    h.suspend()
    await h.svc.flush()
    expect(h.notices).toContain('storage')
    expect(views.length).toBeGreaterThan(0)
  })

  it('refuses resume while a commit is still pending', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(60)
    h.setCommit(() => Promise.resolve(err('STORAGE')))
    await h.svc.handle({ t: 'timer.pause' })
    const r = await h.svc.handle({ t: 'timer.resume' })
    expect(r).toMatchObject({ ok: false, code: 'STORAGE' })
    expect(h.svc.view().kind).toBe('paused')
  })
  it('refuses resume while a suspend commit started outside handle() is still in flight', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(60)
    let settle: (r: Result<void>) => void = () => undefined
    h.setCommit(() => new Promise((res) => (settle = res)))
    h.suspend()
    const p = h.svc.handle({ t: 'timer.resume' })
    settle(err('STORAGE'))
    const r = await p
    expect(r).toMatchObject({ ok: false, code: 'STORAGE' })
    expect(h.svc.view().kind).toBe('paused')
    expect(await file(h)).toMatchObject({ kind: 'running', nodeId: 'n1' })
  })

  it('a start waits for commits that power events queue behind a slow heartbeat write', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(60)
    // Block the heartbeat's atomic write so the queue is busy while the start waits on it.
    let release: () => void = () => undefined
    const gate = new Promise<void>((res) => (release = res))
    const rename = h.fs.rename.bind(h.fs)
    let blocked = false
    h.fs.rename = async (from: string, to: string) => {
      if (!blocked && to === TIMER_PATH) {
        blocked = true
        await gate
      }
      return rename(from, to)
    }
    h.tickN(HEARTBEAT_SEC)
    await new Promise((done) => setTimeout(done, 5))
    expect(blocked).toBe(true)
    const p = h.svc.handle({ ...start, nodeId: 'n2' })
    await new Promise((done) => setTimeout(done, 5)) // the call is now parked on the queue
    // A suspend during the wait queues a commit that the start's first await did not cover.
    let settle: (r: Result<void>) => void = () => undefined
    h.setCommit(() => new Promise((res) => (settle = res)))
    h.suspend()
    release()
    await new Promise((done) => setTimeout(done, 5))
    settle(err('STORAGE'))
    const r = await p
    expect(r).toMatchObject({ ok: false, code: 'STORAGE' })
    expect(h.svc.view().kind).not.toBe('running')
  })

  it('serializes overlapping starts so a failing stop commit cannot let a later start run', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(60)
    h.setCommit(() => Promise.resolve(err('STORAGE')))
    const [a, b] = await Promise.all([
      h.svc.handle({ ...start, nodeId: 'n2' }),
      h.svc.handle({ ...start, nodeId: 'n3' })
    ])
    expect(a).toMatchObject({ ok: false, code: 'STORAGE' })
    expect(b).toMatchObject({ ok: false, code: 'STORAGE' })
    expect(h.svc.view().kind).toBe('idle')
    expect(await file(h)).toMatchObject({ kind: 'running', nodeId: 'n1' })
  })

  it('treats a throwing notice hook as delivered, not as a failed commit', async () => {
    const h = createHarness()
    await h.svc.handle(start)
    h.tickN(HEARTBEAT_SEC + 1)
    await h.svc.flush()
    h.commits.length = 0
    h.hooks.onNotice = () => {
      throw new Error('window destroyed')
    }
    const svc = h.make()
    await svc.recover()
    await svc.flush()
    expect(h.commits).toHaveLength(1)
    expect(h.retryLoops).toBe(0)
    expect(await file(h)).toMatchObject({ kind: 'idle' })
    const r = await svc.handle(start)
    expect(r.ok).toBe(true)
    await svc.dispose()
  })
})
