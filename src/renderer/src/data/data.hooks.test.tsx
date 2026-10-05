// DAT-05..08: CoreProvider, hooks, intents and the test harness (renderWithCore, axe, fake audio).
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { DomainEvent } from '@shared/contract'
import { headerView } from '@core/views'
import {
  emitIntent,
  useDerived,
  useDispatch,
  useDomainEvents,
  useIntent,
  useNotices,
  usePrefs,
  useSteamStatus,
  useTimerView
} from './index'
import {
  createFakeAudio,
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  settle
} from './testing'

function Probe(): React.JSX.Element {
  const timer = useTimerView()
  const steam = useSteamStatus()
  const [prefs, update] = usePrefs()
  const { notices } = useNotices()
  const nodes = useDerived('nodes', ({ state }) => state.nodes.size)
  const header = useDerived('header', ({ state, ctx }) => headerView(state, ctx))
  const dispatch = useDispatch()
  return (
    <div>
      <p data-testid="timer">{timer.kind}</p>
      <p data-testid="steam">{steam.kind}</p>
      <p data-testid="theme">{prefs.theme}</p>
      <p data-testid="notices">{notices.length}</p>
      <p data-testid="nodes">{nodes}</p>
      <p data-testid="chain">{header.chain}</p>
      <button onClick={() => void update({ theme: 'dark' })}>theme</button>
      <button
        onClick={() =>
          void dispatch(
            { t: 'mastery.create', title: 'Chess', lang: 'en' },
            { undoMessage: 'Made it' }
          )
        }
      >
        create
      </button>
      <button onClick={() => void dispatch({ t: 'timer.pause' })}>pause</button>
    </div>
  )
}

describe('DAT-05 provider and hooks', () => {
  it('renders ready on the first paint and follows dispatches', async () => {
    const { core } = renderWithCore(<Probe />)
    expect(screen.getByTestId('timer')).toHaveTextContent('idle')
    expect(screen.getByTestId('steam')).toHaveTextContent('mock')
    await userEvent.click(screen.getByText('theme'))
    await waitFor(() => expect(screen.getByTestId('theme')).toHaveTextContent('dark'))
    expect(core.transport.prefs().theme).toBe('dark')
  })

  it('shows an Undo toast for an undoable change and an errors.* toast for a failure', async () => {
    const core = createTestCore({ demo: true })
    renderWithCore(<Probe />, { core })
    const before = Number(screen.getByTestId('nodes').textContent)
    await userEvent.click(screen.getByText('create'))
    await waitFor(() =>
      expect(Number(screen.getByTestId('nodes').textContent)).toBeGreaterThan(before)
    )
    await userEvent.click(screen.getByText('pause'))
    const toasts = await screen.findAllByTestId('toast')
    expect(toasts.some((t) => t.dataset.tone === 'error')).toBe(true)
    expect(screen.queryByTestId('toast-undo')).toBeNull() // mastery.create has no undo
  })

  it('Undo runs Applied.undo', async () => {
    const core = createTestCore({ demo: true })
    function Del(): React.JSX.Element {
      const dispatch = useDispatch()
      return (
        <button
          onClick={() => {
            const s = [...core.store.state().sessions.values()].find((x) => x.deletedAt === null)
            if (s) void dispatch({ t: 'session.delete', id: s.id })
          }}
        >
          del
        </button>
      )
    }
    renderWithCore(<Del />, { core })
    const live = (): number =>
      [...core.store.state().sessions.values()].filter((s) => s.deletedAt === null).length
    const total = live()
    await userEvent.click(screen.getByText('del'))
    await waitFor(() => expect(live()).toBe(total - 1))
    await userEvent.click(await screen.findByTestId('toast-undo'))
    await waitFor(() => expect(live()).toBe(total))
  })

  it('delivers domain events', async () => {
    const core = createTestCore({ demo: true })
    const got: DomainEvent['t'][][] = []
    function Events(): React.JSX.Element {
      useDomainEvents((events) => got.push(events.map((e) => e.t)))
      return <p>events</p>
    }
    renderWithCore(<Events />, { core })
    const root = [...core.store.state().nodes.values()].find((n) => n.parentId === null)
    await settle(() =>
      core.dispatch({
        t: 'session.addManual',
        nodeId: root?.id ?? '',
        startedAt: core.clock.wallNow() - 7_200_000,
        durationSec: 5400
      })
    )
    expect(got.flat()).toContain('SessionCommitted')
  })

  it('useDerived memoizes per document version', async () => {
    const build = vi.fn(({ state }: { state: { nodes: Map<string, unknown> } }) => state.nodes.size)
    function D(): React.JSX.Element {
      const n = useDerived('count', build)
      return <p data-testid="n">{n}</p>
    }
    const core = createTestCore()
    renderWithCore(<D />, { core })
    const calls = build.mock.calls.length
    await settle(() => core.dispatch({ t: 'settings.update', dailyTargetMin: 30 }))
    await settle(() => core.dispatch({ t: 'prefs.update', patch: { sound: true } }))
    expect(build.mock.calls.length).toBeGreaterThan(calls)
    const after = build.mock.calls.length
    await settle()
    expect(build.mock.calls.length).toBe(after)
  })

  it('useDerived follows deps and tolerates one name with different deps', async () => {
    const builds: Record<string, number> = {}
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    function Row({ id }: { id: string }): React.JSX.Element {
      const v = useDerived(
        'row',
        () => {
          builds[id] = (builds[id] ?? 0) + 1
          return { id: 'value-' + id }
        },
        { deps: [id] }
      )
      return <p data-testid={'row-' + id}>{v.id}</p>
    }
    function Swap(): React.JSX.Element {
      const [id, setId] = useState('a')
      return (
        <>
          <button onClick={() => setId('b')}>swap</button>
          <Row id={id} />
        </>
      )
    }
    const core = createTestCore()
    const first = renderWithCore(<Swap />, { core })
    expect(screen.getByTestId('row-a').textContent).toBe('value-a')
    await userEvent.click(screen.getByText('swap'))
    expect(screen.getByTestId('row-b').textContent).toBe('value-b')
    first.unmount()
    renderWithCore(
      <>
        <Row id="x" />
        <Row id="y" />
      </>,
      { core }
    )
    await settle(() => core.dispatch({ t: 'prefs.update', patch: { sound: true } }))
    expect(screen.getByTestId('row-x').textContent).toBe('value-x')
    expect(screen.getByTestId('row-y').textContent).toBe('value-y')
    const x = builds['x']
    const y = builds['y']
    await settle()
    expect(builds['x']).toBe(x)
    expect(builds['y']).toBe(y)
    expect(errors).not.toHaveBeenCalled()
    errors.mockRestore()
  })
})

describe('DAT-06 intents', () => {
  it('delivers an intent to mounted hosts only', () => {
    const got: unknown[] = []
    function Host(): null {
      useIntent('planEditor', (p) => got.push(p))
      useIntent('newMastery', () => got.push('new'))
      return null
    }
    expect(emitIntent('planEditor', { day: '2026-03-10' })).toBe(0)
    const { unmount } = renderWithCore(<Host />)
    expect(emitIntent('planEditor', { blockId: 'b', nodeId: 'n', day: '2026-03-10' })).toBe(1)
    act(() => {
      emitIntent('newMastery')
    })
    expect(got).toEqual([{ blockId: 'b', nodeId: 'n', day: '2026-03-10' }, 'new'])
    unmount()
    expect(emitIntent('planEditor', {})).toBe(0)
    expect(emitIntent('newMastery')).toBe(0)
  })
})

describe('DAT-07 harness', () => {
  it('renders in zh-CN and passes axe', async () => {
    const { container, core } = renderWithCore(
      <main>
        <h1>Hi</h1>
        <button>OK</button>
      </main>,
      { lang: 'zh-CN' }
    )
    expect(core.lang).toBe('zh-CN')
    await expectNoAxeViolations(container)
  })

  it('axe helper reports violations', async () => {
    const { container } = renderWithCore(<img src="x.png" />)
    await expect(expectNoAxeViolations(container)).rejects.toThrow(/image-alt/)
  })

  it('fake audio counts played cues', () => {
    const audio = createFakeAudio()
    expect(audio.engine.play('start')).toBe(true)
    expect(audio.started).toBe(1)
    expect(audio.contexts).toBe(1)
  })
})
