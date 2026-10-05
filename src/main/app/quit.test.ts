import { describe, expect, it } from 'vitest'
import type { TimerView } from '@shared/contract'
import { err, ok } from '@shared/result'
import { createMainI18n } from './i18n'
import { createQuitGuard, type QuitDeps } from './quit'

const running: TimerView = {
  kind: 'running',
  runId: 'r',
  nodeId: 'n',
  mode: 'stopwatch',
  targetSec: null,
  elapsedSec: 60,
  startedAt: 0,
  promptDue: false
}

function rig(view: TimerView, answer: number | 'reject', stopOk = true) {
  const log: string[] = []
  const refreshed: number[] = []
  let prevented = 0
  let release: () => void = () => undefined
  const done = new Promise<void>((res) => (release = res))
  const deps: QuitDeps = {
    i18n: createMainI18n('en'),
    timerView: () => view,
    stopTimer: () => (log.push('stop'), Promise.resolve(stopOk ? ok(null) : err('STORAGE'))),
    flushAll: () => (log.push('flush'), Promise.resolve()),
    ask: (o) => {
      log.push(`ask:${o.buttons.join('|')}`)
      return answer === 'reject' ? Promise.reject(new Error('x')) : Promise.resolve(answer)
    },
    exit: () => (log.push('exit'), release()),
    refresh: () => void refreshed.push(log.length),
    logger: { debug() {}, info() {}, warn() {}, error: (m) => void log.push(`error:${m}`) }
  }
  const guard = createQuitGuard(deps)
  return {
    guard,
    log,
    refreshed,
    done,
    prevented: () => prevented,
    quit: () => guard.beforeQuit(() => void prevented++)
  }
}

const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 0))

describe('quit with a running timer', () => {
  it('refreshes the language before asking', async () => {
    const r = rig(running, 1)
    r.quit()
    await settle()
    expect(r.refreshed).toEqual([0])
  })

  it('Save and quit stops the timer, flushes, then exits', async () => {
    const r = rig(running, 0)
    expect(r.quit()).toBe(false)
    await r.done
    expect(r.log).toEqual(['ask:Save and quit|Keep practicing', 'stop', 'flush', 'exit'])
    expect(r.quit()).toBe(true)
  })
  it('Keep practicing leaves the app running and the next quit asks again', async () => {
    const r = rig(running, 1)
    r.quit()
    await settle()
    expect(r.log).toEqual(['ask:Save and quit|Keep practicing'])
    r.quit()
    await settle()
    expect(r.log.filter((l) => l.startsWith('ask'))).toHaveLength(2)
  })
  it('does not ask twice while the dialog is open', () => {
    const r = rig(running, 1)
    r.quit()
    r.quit()
    expect(r.log.filter((l) => l.startsWith('ask'))).toHaveLength(1)
    expect(r.prevented()).toBe(2)
  })
  it('survives a failing dialog', async () => {
    const r = rig(running, 'reject')
    r.quit()
    await settle()
    r.quit()
    await settle()
    expect(r.log.filter((l) => l.startsWith('ask'))).toHaveLength(2)
  })
  it('an idle timer flushes and exits without asking', async () => {
    const r = rig({ kind: 'idle' }, 0)
    expect(r.quit()).toBe(false)
    await r.done
    expect(r.log).toEqual(['flush', 'exit'])
  })
  it('still exits when stopping the timer fails', async () => {
    const r = rig(running, 0, false)
    r.quit()
    await r.done
    expect(r.log).toEqual([
      'ask:Save and quit|Keep practicing',
      'stop',
      'error:stopping the timer at quit failed',
      'flush',
      'exit'
    ])
  })
})
