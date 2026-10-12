// The host bridge: timer view and SessionCommitted events become html[data-practice-motion] for the four non-Pixel skins.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createTestCore, renderWithCore, settle, type TestCore } from '@renderer/data/testing'
import { MOTION_ATTR, MOTION_TOKEN_ATTR } from '@renderer/skins/_kit/practiceMotion'
import { PracticeMotionBridge } from './PracticeMotionBridge'

const root = document.documentElement
const kind = (): string | null => root.getAttribute(MOTION_ATTR)
const token = (): string | null => root.getAttribute(MOTION_TOKEN_ATTR)
const nodeOf = (c: TestCore): string => c.store.toSaveData().nodes[0].id

beforeEach(() => {
  root.dataset.skin = 'tabletop'
  root.dataset.reduceMotion = 'off'
})
afterEach(() => {
  for (const a of ['data-skin', 'data-reduce-motion', 'data-hidden']) root.removeAttribute(a)
})

describe('PracticeMotionBridge', () => {
  it('start, pause, resume and saved set the attribute with a rising token; ticks do not', async () => {
    const core = createTestCore({ demo: true })
    renderWithCore(<PracticeMotionBridge />, { core })
    await settle()
    expect(kind()).toBeNull()

    await settle(() => core.dispatch({ t: 'timer.start', nodeId: nodeOf(core), mode: 'stopwatch' }))
    expect(kind()).toBe('start')
    const t1 = Number(token())

    core.clock.advance(60_000)
    await settle(() => core.transport.tick())
    expect(Number(token())).toBe(t1) // a second tick is not an event

    await settle(() => core.dispatch({ t: 'timer.pause' }))
    expect(kind()).toBe('pause')
    const t2 = Number(token())
    expect(t2).toBeGreaterThan(t1)

    await settle(() => core.dispatch({ t: 'timer.resume' }))
    expect(kind()).toBe('resume')
    const t3 = Number(token())
    expect(t3).toBeGreaterThan(t2)

    core.clock.advance(60_000)
    await settle(() => core.transport.tick())
    await settle(() => core.dispatch({ t: 'timer.stop' }))
    expect(kind()).toBe('saved')
    expect(Number(token())).toBeGreaterThan(t3)
  })

  it('a run already open at mount plays nothing', async () => {
    const core = createTestCore({ demo: true })
    await core.dispatch({ t: 'timer.start', nodeId: nodeOf(core), mode: 'stopwatch' })
    renderWithCore(<PracticeMotionBridge />, { core })
    await settle()
    expect(kind()).toBeNull()
    core.clock.advance(60_000)
    await settle(() => core.transport.tick())
    expect(kind()).toBeNull()
  })

  it('shows nothing for Pixel, under Reduce Motion, while hidden, or in Quiet', async () => {
    const core = createTestCore({ demo: true, prefs: { quiet: true } })
    renderWithCore(<PracticeMotionBridge />, { core })
    await settle()
    await settle(() => core.dispatch({ t: 'timer.start', nodeId: nodeOf(core), mode: 'stopwatch' }))
    expect(kind()).toBeNull() // Quiet
    await settle(() => core.dispatch({ t: 'timer.pause' }))

    root.dataset.skin = 'pixel'
    await settle(() => core.dispatch({ t: 'timer.resume' }))
    expect(kind()).toBeNull()
    root.dataset.skin = 'danqing'
    root.dataset.reduceMotion = 'on'
    await settle(() => core.dispatch({ t: 'timer.pause' }))
    expect(kind()).toBeNull()
    root.dataset.reduceMotion = 'off'
    root.dataset.hidden = ''
    await settle(() => core.dispatch({ t: 'timer.resume' }))
    expect(kind()).toBeNull()
  })

  it('unmount removes the attributes and stops listening', async () => {
    const core = createTestCore({ demo: true })
    const view = renderWithCore(<PracticeMotionBridge />, { core })
    await settle()
    await settle(() => core.dispatch({ t: 'timer.start', nodeId: nodeOf(core), mode: 'stopwatch' }))
    expect(kind()).toBe('start')
    view.unmount()
    expect(kind()).toBeNull()
    expect(token()).toBeNull()
  })
})
