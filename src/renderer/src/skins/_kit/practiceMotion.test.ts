import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { TimerView } from '@shared/contract'
import {
  MOTION_ATTR,
  MOTION_HOLD_MS,
  MOTION_TOKEN_ATTR,
  SAVED_MEMORY,
  createPracticeMotion,
  timerTransition,
  type PracticeMotion
} from './practiceMotion'

const root = document.documentElement
const kind = (): string | null => root.getAttribute(MOTION_ATTR)
const token = (): number => Number(root.getAttribute(MOTION_TOKEN_ATTR))
const flush = async (): Promise<void> => {
  await vi.advanceTimersByTimeAsync(0)
}

const run = (
  k: 'running' | 'paused',
  runId = 'r1',
  extra: Partial<Extract<TimerView, { kind: 'running' | 'paused' }>> = {}
): TimerView => ({
  kind: k,
  runId,
  nodeId: 'n',
  mode: 'stopwatch',
  targetSec: null,
  elapsedSec: 0,
  startedAt: 1,
  promptDue: false,
  ...extra
})
const idle: TimerView = { kind: 'idle' }

describe('timerTransition', () => {
  it('maps the open and close of a run and ignores the rest', () => {
    expect(timerTransition(idle, run('running'))).toBe('start')
    expect(timerTransition(run('running'), run('paused', 'r1', { pausedReason: 'user' }))).toBe(
      'pause'
    )
    expect(timerTransition(run('paused'), run('running'))).toBe('resume')
    expect(timerTransition(run('running', 'a'), run('running', 'b'))).toBe('start')
    // ticks, prompts and ending a run are not events (saving comes from SessionCommitted)
    expect(timerTransition(run('running'), run('running', 'r1', { elapsedSec: 5 }))).toBeNull()
    expect(timerTransition(run('running'), run('running', 'r1', { promptDue: true }))).toBeNull()
    expect(timerTransition(run('running'), idle)).toBeNull()
    expect(timerTransition(idle, idle)).toBeNull()
    expect(timerTransition(run('paused'), run('paused', 'r1', { elapsedSec: 9 }))).toBeNull()
    // a pause the player did not make is silent
    expect(
      timerTransition(run('running'), run('paused', 'r1', { pausedReason: 'sleep' }))
    ).toBeNull()
    expect(timerTransition(run('running'), run('paused', 'r1', { pausedReason: 'gap' }))).toBeNull()
  })
})

describe('practice motion lifecycle', () => {
  let m: PracticeMotion
  beforeEach(() => {
    vi.useFakeTimers()
    root.dataset.skin = 'danqing'
    m = createPracticeMotion()
  })
  afterEach(() => {
    m.dispose()
    for (const a of ['data-skin', 'data-hidden', 'data-reduce-motion']) root.removeAttribute(a)
    vi.useRealTimers()
  })

  it('sets the attribute and a token, then removes both after the hold time', () => {
    const t = m.emit('start')
    expect(t).not.toBeNull()
    expect(kind()).toBe('start')
    expect(token()).toBe(t)
    vi.advanceTimersByTime(MOTION_HOLD_MS.start - 1)
    expect(kind()).toBe('start')
    vi.advanceTimersByTime(1)
    expect(kind()).toBeNull()
    expect(root.hasAttribute(MOTION_TOKEN_ATTR)).toBe(false)
  })

  it('holds every kind for 120-350 ms', () => {
    for (const v of Object.values(MOTION_HOLD_MS)) {
      expect(v).toBeGreaterThanOrEqual(120)
      expect(v).toBeLessThanOrEqual(350)
    }
  })

  it('gives each event a larger token and a second event replaces the first', () => {
    const a = m.emit('pause') as number
    const b = m.emit('start') as number
    expect(b).toBeGreaterThan(a)
    expect(kind()).toBe('start')
    vi.advanceTimersByTime(MOTION_HOLD_MS.pause) // the first event's timer must not end the second early
    expect(kind()).toBe('start')
    vi.advanceTimersByTime(MOTION_HOLD_MS.start - MOTION_HOLD_MS.pause)
    expect(kind()).toBeNull()
  })

  it('plays a saved session once; seen history never plays', () => {
    m.seeSaved('old')
    expect(m.emitSaved('old')).toBeNull()
    expect(m.emitSaved('s1')).not.toBeNull()
    vi.advanceTimersByTime(MOTION_HOLD_MS.saved)
    expect(m.emitSaved('s1')).toBeNull()
    expect(kind()).toBeNull()
  })

  it('remembers a bounded number of ids', () => {
    for (let i = 0; i < SAVED_MEMORY + 5; i++) m.seeSaved(`s${i}`)
    expect(m.emitSaved('s0')).not.toBeNull() // forgotten
    expect(m.emitSaved(`s${SAVED_MEMORY + 4}`)).toBeNull() // recent, kept
  })

  it('shows nothing while Quiet is on, for Pixel, for no skin, hidden, or reduced motion', () => {
    m.setQuiet(true)
    expect(m.emit('start')).toBeNull()
    m.setQuiet(false)
    root.dataset.skin = 'pixel'
    expect(m.emit('start')).toBeNull()
    root.removeAttribute('data-skin')
    expect(m.emit('start')).toBeNull()
    root.dataset.skin = 'tabletop'
    root.dataset.hidden = ''
    expect(m.emit('start')).toBeNull()
    delete root.dataset.hidden
    root.dataset.reduceMotion = 'on'
    expect(m.emit('start')).toBeNull()
    root.dataset.reduceMotion = 'off'
    expect(m.emit('start')).not.toBeNull()
    expect(kind()).toBe('start')
  })

  it('a dropped saved event still counts as seen (no replay when the gate reopens)', () => {
    m.setQuiet(true)
    expect(m.emitSaved('s9')).toBeNull()
    m.setQuiet(false)
    expect(m.emitSaved('s9')).toBeNull()
  })

  it('ends a showing event at once when a gate closes', async () => {
    m.emit('start')
    root.dataset.hidden = ''
    await flush()
    expect(kind()).toBeNull()
    delete root.dataset.hidden
    m.emit('pause')
    m.setQuiet(true)
    expect(kind()).toBeNull()
    m.setQuiet(false)
    m.emit('pause')
    root.dataset.skin = 'pixel'
    await flush()
    expect(kind()).toBeNull()
  })

  it('dispose cancels the timer and removes the attributes, and later gate changes do nothing', async () => {
    m.emit('saved')
    m.dispose()
    expect(kind()).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
    root.dataset.hidden = ''
    await flush()
    expect(kind()).toBeNull()
  })

  it('leaves no timer behind once the hold ends', () => {
    m.emit('resume')
    vi.advanceTimersByTime(MOTION_HOLD_MS.resume)
    expect(vi.getTimerCount()).toBe(0)
  })
})
