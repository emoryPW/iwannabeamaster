import { describe, expect, it } from 'vitest'
import type { CommittedSegment } from '@shared/contract'
import { createFakeClock } from './testing'
import { IDLE, recoverFromFile, step, toFile } from './index'
import type { StepResult, TimerCfg, TimerEffect, TimerEvent, TimerState } from './types'

const cfg: TimerCfg = { promptAfterSec: 3 * 3600, tzOffsetMin: () => 60 }
const start = (n = 1): TimerEvent => ({
  t: 'start',
  nodeId: 'n1',
  mode: 'stopwatch',
  runId: 'run-1',
  segmentId: `seg-${n}`
})

function setup(p: Partial<TimerCfg> = {}) {
  const clock = createFakeClock()
  const c = { ...cfg, ...p }
  let state: TimerState = IDLE
  const log: TimerEffect[] = []
  const send = (e: TimerEvent): StepResult => {
    const r = step(state, e, clock, c)
    state = r.state
    log.push(...r.effects)
    return r
  }
  const run = (sec: number, stepSec = 1): void => {
    for (let i = 0; i < sec / stepSec; i++) {
      clock.advance(stepSec * 1000)
      send({ t: 'tick' })
    }
  }
  const commits = (): CommittedSegment[] =>
    log.flatMap((e) => (e.t === 'CommitSegment' ? [e.segment] : []))
  return {
    clock,
    send,
    run,
    commits,
    log,
    get state() {
      return state
    }
  }
}

describe('TMR-01 start persists first', () => {
  it('emits PersistTimerFile (running) before the state is used', () => {
    const t = setup()
    const r = t.send(start())
    expect(r.state.kind).toBe('running')
    expect(r.effects[0]).toMatchObject({ t: 'PersistTimerFile', file: { kind: 'running' } })
    expect(t.send(start(2)).effects).toEqual([]) // start while running is the service's job
  })
  it('a countdown keeps its target; a stopwatch has none', () => {
    const t = setup()
    t.send({
      t: 'start',
      nodeId: 'n',
      mode: 'countdown',
      targetSec: 60,
      runId: 'r',
      segmentId: 's'
    })
    expect(toFile(t.state)).toMatchObject({ targetSec: 60, mode: 'countdown' })
  })
})

describe('TMR-02 recovery', () => {
  it('commits a 90 s kill once and is idempotent over relaunches', () => {
    const t = setup()
    t.send(start())
    t.run(90, 15)
    const file = [...t.log].reverse().find((e) => e.t === 'PersistTimerFile')
    if (file?.t !== 'PersistTimerFile') throw new Error('no file')
    const first = recoverFromFile(file.file)
    expect(first.state.kind).toBe('idle')
    const segs = first.effects.filter((e) => e.t === 'CommitSegment')
    expect(segs).toHaveLength(1)
    expect(segs[0]).toMatchObject({
      segment: { segmentId: 'seg-1', durationSec: 90, flags: { recovered: true } }
    })
    expect(first.effects.some((e) => e.t === 'Notify' && e.kind === 'recovered')).toBe(true)
    // Second relaunch reads the rewritten idle file: nothing more.
    const rewritten = first.effects.find((e) => e.t === 'PersistTimerFile')
    if (rewritten?.t !== 'PersistTimerFile') throw new Error('no rewrite')
    expect(recoverFromFile(rewritten.file)).toEqual({ state: IDLE, effects: [] })
    // A crash before the rewrite recovers the same segment id again (store dedups by Session.id).
    expect(recoverFromFile(file.file)).toEqual(first)
  })
  it('paused and short files recover to idle without commits', () => {
    const t = setup()
    t.send(start())
    t.run(30, 5)
    t.send({ t: 'pause' })
    expect(recoverFromFile(toFile(t.state)).effects.some((e) => e.t === 'CommitSegment')).toBe(
      false
    )
    const short = setup()
    short.send(start())
    short.run(4)
    const r = recoverFromFile(toFile(short.state))
    expect(r.effects.some((e) => e.t === 'CommitSegment' || e.t === 'Notify')).toBe(false)
  })
})

describe('TMR-03 floor and segments', () => {
  it('drops under 5 s and keeps 5 s', () => {
    const a = setup()
    a.send(start())
    a.run(4)
    a.send({ t: 'stop' })
    expect(a.commits()).toHaveLength(0)
    const b = setup()
    b.send(start())
    b.run(5)
    b.send({ t: 'stop' })
    expect(b.commits().map((s) => s.durationSec)).toEqual([5])
  })
  it('pause then resume gives two segments sharing runId', () => {
    const t = setup()
    t.send(start())
    t.run(60)
    t.send({ t: 'pause' })
    expect(t.state).toMatchObject({ kind: 'paused', reason: 'user' })
    t.clock.advance(30_000)
    t.send({ t: 'resume', segmentId: 'seg-2' })
    t.run(61)
    t.send({ t: 'stop' })
    const c = t.commits()
    expect(c.map((s) => [s.segmentId, s.runId, s.durationSec, s.tzOffsetMin])).toEqual([
      ['seg-1', 'run-1', 60, 60],
      ['seg-2', 'run-1', 61, 60]
    ])
    expect(t.state.kind).toBe('idle')
  })
  it('stop from paused and no-ops from idle', () => {
    const t = setup()
    expect(t.send({ t: 'stop' }).effects).toEqual([])
    expect(t.send({ t: 'pause' }).effects).toEqual([])
    expect(t.send({ t: 'resume', segmentId: 'x' }).effects).toEqual([])
    expect(t.send({ t: 'tick' }).effects).toEqual([])
    expect(t.send({ t: 'suspend' }).effects).toEqual([])
    expect(t.send({ t: 'powerResume' }).effects).toEqual([])
    expect(t.send({ t: 'answerPrompt', action: 'keep' }).effects).toEqual([])
    t.send(start())
    t.run(10)
    t.send({ t: 'pause' })
    expect(t.send({ t: 'powerResume' }).effects).toEqual([])
    expect(t.send({ t: 'answerPrompt', action: 'keep' }).effects).toEqual([])
    t.send({ t: 'stop' })
    expect(t.state.kind).toBe('idle')
  })
  it('a countdown chimes once and keeps counting', () => {
    const t = setup()
    t.send({
      t: 'start',
      nodeId: 'n',
      mode: 'countdown',
      targetSec: 10,
      runId: 'r',
      segmentId: 's'
    })
    t.run(20)
    expect(t.log.filter((e) => e.t === 'Notify' && e.kind === 'chime')).toHaveLength(1)
    expect(t.state).toMatchObject({ kind: 'running', elapsedMs: 20_000 })
  })
  it('heartbeat persists every 15 s', () => {
    const t = setup()
    t.send(start())
    t.run(45)
    expect(t.log.filter((e) => e.t === 'PersistTimerFile')).toHaveLength(1 + 3)
  })
})

describe('TMR-04 clock edits', () => {
  it('wall +1 h with monotonic +1 s grows 1 s; wall set back never shrinks', () => {
    const t = setup()
    t.send(start())
    t.clock.advanceMono(1000)
    t.clock.editWall(3_600_000)
    t.send({ t: 'tick' })
    expect(t.state).toMatchObject({ elapsedMs: 1000 })
    t.clock.advanceMono(1000)
    t.clock.editWall(-7_200_000)
    t.send({ t: 'tick' })
    expect(t.state).toMatchObject({ elapsedMs: 2000 })
    t.clock.advance(1000)
    t.send({ t: 'tick' })
    expect(t.state).toMatchObject({ elapsedMs: 3000 })
  })
})

describe('review fixes', () => {
  it('heartbeat persists within 15 s even when the wall clock is set back', () => {
    const t = setup()
    t.send(start())
    t.run(600)
    t.clock.editWall(-3_600_000)
    const before = t.log.length
    t.run(15)
    expect(t.log.slice(before).some((e) => e.t === 'PersistTimerFile')).toBe(true)
  })
  it('a paused countdown resumes with the remaining time and chimes once', () => {
    const t = setup()
    t.send({
      t: 'start',
      nodeId: 'n',
      mode: 'countdown',
      targetSec: 25,
      runId: 'r',
      segmentId: 's'
    })
    t.run(20)
    t.send({ t: 'pause' })
    expect(t.state).toMatchObject({ kind: 'paused', targetSec: 5 })
    t.send({ t: 'resume', segmentId: 's2' })
    t.run(10)
    t.send({ t: 'pause' })
    expect(t.log.filter((e) => e.t === 'Notify' && e.kind === 'chime')).toHaveLength(1)
    expect(t.state).toMatchObject({ kind: 'paused', targetSec: null })
    t.send({ t: 'resume', segmentId: 's3' })
    t.run(10)
    expect(t.log.filter((e) => e.t === 'Notify' && e.kind === 'chime')).toHaveLength(1)
  })
  it('recover is a step event from idle and ignored otherwise', () => {
    const t = setup()
    const file = {
      v: 1 as const,
      kind: 'paused' as const,
      runId: 'r',
      nodeId: 'n',
      mode: 'stopwatch' as const,
      targetSec: null,
      pausedAt: 0,
      reason: 'user' as const
    }
    expect(t.send({ t: 'recover', file }).state.kind).toBe('idle')
    t.send(start())
    expect(t.send({ t: 'recover', file }).effects).toEqual([])
  })
  it('commits are clamped to the 12 h cap', () => {
    const t = setup()
    t.send(start())
    for (let i = 0; i < 440 && t.state.kind === 'running'; i++) {
      t.clock.advance(100_000)
      t.send({ t: 'tick' })
      t.send({ t: 'answerPrompt', action: 'keep' }) // the user keeps the timer running
    }
    expect(t.state.kind).toBe('idle')
    const c = t.commits()
    expect(c).toHaveLength(1)
    expect(c[0].durationSec).toBe(43_200)
    expect(c[0].flags.autoCapped).toBe(true)
  })
})

describe('TMR-05 suspend', () => {
  it('ends the session at the suspend instant and pauses as sleep', () => {
    const t = setup()
    t.send(start())
    t.run(100)
    t.clock.advance(500)
    t.send({ t: 'suspend' })
    t.clock.advanceMono(0)
    t.clock.editWall(8 * 3_600_000)
    t.send({ t: 'powerResume' })
    expect(t.state).toMatchObject({ kind: 'paused', reason: 'sleep' })
    expect(t.commits().map((s) => s.durationSec)).toEqual([100])
    expect(t.log.some((e) => e.t === 'Notify' && e.kind === 'slept')).toBe(true)
  })
  it('powerResume on a running timer closes the segment as a sleep', () => {
    const t = setup()
    t.send(start())
    t.run(10)
    t.clock.advance(8 * 3_600_000)
    t.send({ t: 'powerResume' })
    expect(t.state).toMatchObject({ kind: 'paused', reason: 'sleep' })
    expect(t.commits().map((s) => s.durationSec)).toEqual([10])
    expect(t.log.some((e) => e.t === 'Notify' && e.kind === 'slept')).toBe(true)
  })
  it('a hung loop before suspend is uncounted', () => {
    const t = setup()
    t.send(start())
    t.run(60)
    t.clock.advance(300_000)
    t.send({ t: 'suspend' })
    expect(t.commits().map((s) => s.durationSec)).toEqual([60])
  })
})

describe('TMR-06 gap', () => {
  it('both clocks advancing over 120 s pauses as gap, uncounted', () => {
    const t = setup()
    t.send(start())
    t.run(60)
    t.clock.advance(200_000)
    t.send({ t: 'tick' })
    expect(t.state).toMatchObject({ kind: 'paused', reason: 'gap' })
    expect(t.commits()).toMatchObject([{ durationSec: 60, flags: { gap: true } }])
  })
  it('pause and stop after a gap do not count it either', () => {
    const a = setup()
    a.send(start())
    a.run(30)
    a.clock.advance(300_000)
    a.send({ t: 'pause' })
    expect(a.commits().map((s) => s.durationSec)).toEqual([30])
    const b = setup()
    b.send(start())
    b.run(30)
    b.clock.advance(300_000)
    b.send({ t: 'stop' })
    expect(b.commits().map((s) => s.durationSec)).toEqual([30])
  })
})

describe('TMR-07 forgotten timer', () => {
  const promptCfg = { promptAfterSec: 4 * 3600 }
  it('prompts at the setting, then hourly after Keep', () => {
    const t = setup(promptCfg)
    t.send(start())
    t.run(4 * 3600 - 60, 60)
    expect(t.log.some((e) => e.t === 'Prompt')).toBe(false)
    t.run(60, 60)
    const prompts = (): number[] => t.log.flatMap((e) => (e.t === 'Prompt' ? [e.elapsedSec] : []))
    expect(prompts()).toEqual([14_400])
    expect(t.state).toMatchObject({ kind: 'running', promptAtMs: 14_400_000 })
    t.send({ t: 'answerPrompt', action: 'keep' })
    t.run(3600, 60)
    expect(prompts()).toHaveLength(2)
    t.send({ t: 'answerPrompt', action: 'keep' })
    expect(t.commits()).toHaveLength(0)
  })
  it('unanswered 10 minutes commits up to the prompt and stops with a notice', () => {
    const t = setup(promptCfg)
    t.send(start())
    t.run(4 * 3600 + 11 * 60, 60)
    expect(t.state.kind).toBe('idle')
    expect(t.commits().map((s) => s.durationSec)).toEqual([14_400])
    expect(t.log.find((e) => e.t === 'Notify' && e.kind === 'missingTime')).toMatchObject({
      params: { sec: 600 }
    })
  })
  it('answer Stop now commits everything; Stop at HH:MM commits up to it', () => {
    const a = setup(promptCfg)
    a.send(start())
    a.run(4 * 3600 + 120, 60)
    a.send({ t: 'answerPrompt', action: 'stop' })
    expect(a.commits().map((s) => s.durationSec)).toEqual([14_520])
    const b = setup(promptCfg)
    b.send(start())
    const t0 = b.clock.wallNow()
    b.run(4 * 3600 + 120, 60)
    b.send({ t: 'answerPrompt', action: 'stopAt', at: t0 + 3 * 3600_000 })
    expect(b.commits().map((s) => s.durationSec)).toEqual([10_800])
    expect(b.state.kind).toBe('idle')
    const c = setup(promptCfg)
    c.send(start())
    c.run(4 * 3600 + 120, 60)
    c.send({ t: 'answerPrompt', action: 'stopAt' })
    expect(c.commits().map((s) => s.durationSec)).toEqual([14_520])
  })
  it('12 h commits autoCapped and goes idle', () => {
    const t = setup({ promptAfterSec: 8 * 3600 })
    t.send(start())
    for (let i = 0; i < 12 * 60 + 1 && t.state.kind === 'running'; i++) {
      t.clock.advance(60_000)
      t.send({ t: 'tick' })
      if (t.state.kind === 'running' && t.state.promptAtMs !== null) {
        t.send({ t: 'answerPrompt', action: 'keep' })
      }
    }
    expect(t.state.kind).toBe('idle')
    expect(t.commits()).toMatchObject([{ durationSec: 43_200, flags: { autoCapped: true } }])
  })
})

describe('countdown chime on the crossing event', () => {
  const cd = (): TimerEvent => ({ ...start(), mode: 'countdown', targetSec: 25 }) as TimerEvent
  const chimes = (t: ReturnType<typeof setup>): number =>
    t.log.filter((e) => e.t === 'Notify' && e.kind === 'chime').length
  for (const ev of ['pause', 'suspend', 'stop'] as const) {
    it(`chimes once when ${ev} crosses zero, and resume never chimes late`, () => {
      const t = setup()
      t.send(cd())
      t.run(24)
      t.clock.advance(800)
      t.send({ t: 'tick' })
      expect(chimes(t)).toBe(0)
      t.clock.advance(500)
      t.send({ t: ev })
      expect(chimes(t)).toBe(1)
      if (ev === 'stop') return
      t.send({ t: 'resume', segmentId: 'seg-2' })
      t.run(10)
      expect(chimes(t)).toBe(1)
    })
  }
})

describe('countdown chime on run-ending events', () => {
  const chimes = (t: ReturnType<typeof setup>): number =>
    t.log.filter((e) => e.t === 'Notify' && e.kind === 'chime').length
  const cdT = (sec: number): TimerEvent =>
    ({ ...start(), mode: 'countdown', targetSec: sec }) as TimerEvent

  it('chimes once on the tick that hits the 12 h cap', () => {
    const t = setup()
    t.send(cdT(43_200))
    for (let i = 0; i < 432; i++) {
      t.clock.advance(100_000)
      t.send({ t: 'tick' })
      if (t.state.kind === 'running' && t.state.promptAtMs !== null) {
        t.send({ t: 'answerPrompt', action: 'keep' })
      }
    }
    expect(t.state.kind).toBe('idle')
    expect(chimes(t)).toBe(1)
    expect(t.commits()).toMatchObject([{ durationSec: 43_200, flags: { autoCapped: true } }])
  })

  it('chimes once when an unanswered prompt stops the run on the crossing tick', () => {
    const t = setup()
    t.send(cdT(11_400))
    t.run(10_800, 100)
    expect(t.state.kind).toBe('running')
    t.run(600, 100)
    expect(t.state.kind).toBe('idle')
    expect(chimes(t)).toBe(1)
  })

  it('chimes once when answerPrompt stop crosses zero between ticks', () => {
    const t = setup()
    t.send(cdT(10_801))
    t.run(10_800)
    t.clock.advance(800)
    t.send({ t: 'tick' })
    t.clock.advance(500)
    t.send({ t: 'answerPrompt', action: 'stop' })
    expect(t.state.kind).toBe('idle')
    expect(chimes(t)).toBe(1)
  })

  it('chimes once when answerPrompt stopAt commits past the target', () => {
    const t = setup()
    t.send(cdT(10_801))
    t.run(10_800)
    t.clock.advance(800)
    t.send({ t: 'tick' })
    t.clock.advance(500)
    t.send({ t: 'answerPrompt', action: 'stopAt', at: t.clock.wallNow() })
    expect(chimes(t)).toBe(1)
  })
})
