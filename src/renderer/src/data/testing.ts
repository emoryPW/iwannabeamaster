// Test harness for every UI task: `import { createTestCore, renderWithCore, expectNoAxeViolations } from
// '@renderer/data/testing'`. Never imported by production code.
import { createElement, type ReactElement } from 'react'
import { act, render, type RenderResult } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import axe from 'axe-core'
import { createDemoWorld } from '@core/demo'
import { createStore, type Store } from '@core/store'
import { createFakeClock, type FakeClock } from '@core/timer/testing'
import type { Command, DispatchReply, Snapshot } from '@shared/contract'
import { at, emptyDocState } from '@shared/testing'
import type { DocState, Lang } from '@shared/types'
import { createI18n } from '@renderer/app/i18n'
import { CoreProvider } from '@renderer/app/providers'
import { AudioEngine, type AudioContextLike } from '@renderer/audio'
import { LiveAnnouncer } from '@renderer/ui/LiveAnnouncer'
import { ToastProvider } from '@renderer/ui/Toast'
import { createClockCtx } from '@renderer/dev/clockCtx'
import {
  createMemoryTransport,
  type MemoryTransport,
  type MemoryTransportOptions
} from '@renderer/dev/memoryTransport'

/** 2026-03-10 12:00 UTC: the default "now" of every test core. */
export const TEST_NOW = at('2026-03-10T12:00')

export interface TestCoreOptions {
  /** Epoch ms the fake clock starts at (default TEST_NOW). */
  now?: number
  /** Start from the T13b demo world (ids `demo-m1..m3`) instead of an empty document. */
  demo?: boolean
  /** Start from this document instead (takes precedence over `demo`), e.g. a trimmed demo world. */
  world?: DocState
  /** Language of the demo world's text and of `renderWithCore` (default `en`). */
  lang?: Lang
  prefs?: MemoryTransportOptions['prefs']
}

export interface TestCore {
  store: Store
  transport: MemoryTransport
  clock: FakeClock
  /** Sends a command through the transport, as the UI does. */
  dispatch: (cmd: Command) => Promise<DispatchReply>
  lang: Lang
}

export function createTestCore(opts: TestCoreOptions = {}): TestCore {
  const now = opts.now ?? TEST_NOW
  const lang = opts.lang ?? 'en'
  const clock = createFakeClock(now)
  const world = opts.world
    ? opts.world
    : opts.demo
      ? createDemoWorld({ lang, now, scale: 'normal', tzOffsetMin: 0 })
      : emptyDocState({ clock: now })
  const ctx = createClockCtx(clock, { deviceId: world.deviceId, idPrefix: 'tst-' })
  const store = createStore(world, ctx)
  store.reconcileDerived()
  const transport = createMemoryTransport({
    store,
    clock,
    ctx,
    ...(opts.prefs ? { prefs: opts.prefs } : {})
  })
  return {
    store,
    transport,
    clock,
    lang,
    dispatch: (cmd) => transport.invoke('core:dispatch', cmd)
  }
}

export interface RenderWithCoreOptions extends TestCoreOptions {
  /** Reuse a core (to dispatch before rendering or share it between renders). */
  core?: TestCore
}

export interface RenderedWithCore extends RenderResult {
  core: TestCore
}

/** Renders `ui` inside i18n, toasts, the live announcer and a CoreProvider on a memory transport; ready at once. */
export function renderWithCore(
  ui: ReactElement,
  opts: RenderWithCoreOptions = {}
): RenderedWithCore {
  const core = opts.core ?? createTestCore(opts)
  const i18n = createI18n(core.lang)
  const clock = core.clock
  const tree = createElement(
    I18nextProvider,
    { i18n },
    createElement(
      ToastProvider,
      null,
      createElement(
        LiveAnnouncer,
        null,
        createElement(
          CoreProvider,
          {
            transport: core.transport,
            initial: snapshotOf(core),
            now: () => clock.wallNow(),
            tzOffsetMin: () => 0
          },
          ui
        )
      )
    )
  )
  const result = render(tree)
  return Object.assign(result, { core })
}

/** Runs `fn` (a dispatch, a clock tick ...) and lets React and the mirror settle. */
export async function settle(fn: () => unknown = () => undefined): Promise<void> {
  await act(async () => {
    await fn()
  })
}

function snapshotOf(core: TestCore): Snapshot {
  const { store, transport } = core
  return {
    version: store.version(),
    doc: store.toSaveData(),
    prefs: transport.prefs(),
    timer: transport.timer.view(),
    steam: {
      kind: 'mock',
      available: true,
      reason: null,
      appId: 480,
      pendingUnlocks: 0,
      lastSyncAt: null,
      language: null,
      cloud: null
    },
    notices: [],
    readonly: false,
    edition: 'full'
  }
}

/** Fails the test on any axe violation; colour contrast is off (jsdom has no layout or computed colours). */
export async function expectNoAxeViolations(container: Element): Promise<void> {
  const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
  const lines = results.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`
  )
  if (lines.length > 0) throw new Error(`axe violations:\n${lines.join('\n')}`)
}

export interface FakeAudio {
  engine: AudioEngine
  context: AudioContextLike
  /** Buffer sources started so far (one per played cue). */
  readonly started: number
  readonly contexts: number
}

/** An AudioEngine on a fake WebAudio context, so tests can assert that a cue played. */
export function createFakeAudio(): FakeAudio {
  const counts = { started: 0, contexts: 0 }
  const gain = { gain: { value: 1 }, connect: (d: unknown) => d }
  const context: AudioContextLike = {
    state: 'running',
    sampleRate: 8000,
    destination: {},
    createBuffer: (_c, length) => {
      const data = new Float32Array(length)
      return { getChannelData: () => data }
    },
    createBufferSource: () => ({
      buffer: null,
      connect: (d: unknown) => d,
      start: () => {
        counts.started++
      }
    }),
    createGain: () => ({ ...gain, gain: { value: 1 } }),
    resume: () => Promise.resolve()
  }
  const engine = new AudioEngine({
    createContext: () => {
      counts.contexts++
      return context
    },
    isHidden: () => false
  })
  return {
    engine,
    context,
    get started() {
      return counts.started
    },
    get contexts() {
      return counts.contexts
    }
  }
}
