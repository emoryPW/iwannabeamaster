import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import {
  createFakeAudio,
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  settle
} from '@renderer/data/testing'
import { useIntent } from '@renderer/data'
import { TimerBar } from './TimerBar'
import { instantOf } from './Prompts'

const MIN = 60_000

/** Renders the bar on a demo core; returns helpers that advance the fake clock a minute at a time. */
function setup(lang: 'en' | 'zh-CN' = 'en', audio?: ReturnType<typeof createFakeAudio>) {
  const core = createTestCore({ demo: true, lang })
  return mount(core, audio)
}

/** An empty profile with one AI-template mastery (it has "Linear algebra" / 线性代数). */
async function setupTemplate(lang: 'en' | 'zh-CN') {
  const core = createTestCore({ lang })
  await core.dispatch({ t: 'mastery.create', title: 'AI', lang, templateId: 'ai' })
  return mount(core)
}

function mount(
  core: ReturnType<typeof createTestCore>,
  audio?: ReturnType<typeof createFakeAudio>
) {
  const view = renderWithCore(<TimerBar {...(audio ? { audio: audio.engine } : {})} />, { core })
  const run = async (minutes: number): Promise<void> => {
    for (let i = 0; i < minutes; i++) {
      core.clock.advance(MIN)
      await settle(() => core.transport.tick())
    }
  }
  return { core, view, run }
}

async function pick(user: ReturnType<typeof userEvent.setup>, query: string): Promise<void> {
  const box = screen.getByTestId('timer-node')
  await user.clear(box)
  await user.type(box, query)
  await user.click(within(screen.getByRole('listbox')).getAllByRole('option')[0])
}

describe('TBAR-01 start, pause, stop creates a session', () => {
  it('has the ids and records a session on stop', async () => {
    const { core, run } = setup()
    for (const id of ['timer-start', 'timer-pause', 'timer-stop', 'timer-elapsed']) {
      expect(screen.getByTestId(id)).toBeInTheDocument()
    }
    expect(screen.getByTestId('timer-pause')).toBeDisabled()
    const before = core.store.state().sessions.size
    const user = userEvent.setup()
    await user.click(screen.getByTestId('timer-start'))
    expect(core.transport.timer.view().kind).toBe('running')
    expect(core.transport.prefs().lastNodeId).not.toBeNull()
    await run(10)
    expect(screen.getByTestId('timer-elapsed')).toHaveTextContent('10:00')
    await user.click(screen.getByTestId('timer-pause'))
    expect(core.store.state().sessions.size).toBe(before + 1)
    expect(screen.getByTestId('timer-resume')).toBeInTheDocument()
    await user.click(screen.getByTestId('timer-resume'))
    await run(5)
    await user.click(screen.getByTestId('timer-stop'))
    expect(core.store.state().sessions.size).toBe(before + 2)
    expect(core.transport.timer.view().kind).toBe('idle')
    expect(screen.getByTestId('timer-start')).toBeEnabled()
  })

  it('announces elapsed time once a minute at most', async () => {
    const { run } = setup()
    const user = userEvent.setup()
    await user.click(screen.getByTestId('timer-start'))
    await run(3)
    expect(screen.getByTestId('live-polite')).toHaveTextContent('3 minutes of practice')
    expect(screen.getByTestId('timer-elapsed')).not.toHaveAttribute('aria-live')
  })

  it('announces exactly once per elapsed minute when ticked every 15 s', async () => {
    const { core } = setup()
    const live = screen.getByTestId('live-polite')
    const spoken: string[] = []
    const obs = new MutationObserver(() => {
      const text = (live.textContent ?? '').trim()
      if (/of practice/.test(text)) spoken.push(text)
    })
    obs.observe(live, { childList: true, characterData: true, subtree: true })
    await userEvent.setup().click(screen.getByTestId('timer-start'))
    for (let i = 0; i < 12; i++) {
      core.clock.advance(15_000)
      await settle(() => core.transport.tick())
    }
    obs.disconnect()
    expect(spoken).toEqual([
      '1 minute of practice',
      '2 minutes of practice',
      '3 minutes of practice'
    ])
  })

  it('counts forward locally when main does not push on every tick', async () => {
    const { core } = setup()
    await userEvent.setup().click(screen.getByTestId('timer-start'))
    core.clock.advance(90_000)
    await waitFor(() => expect(screen.getByTestId('timer-elapsed')).toHaveTextContent('01:30'), {
      timeout: 3000
    })
  })

  it('plays the start cue when sound is on', async () => {
    const audio = createFakeAudio()
    const core = createTestCore({ demo: true, prefs: { sound: true } })
    renderWithCore(<TimerBar audio={audio.engine} />, { core })
    await userEvent.setup().click(screen.getByTestId('timer-start'))
    expect(audio.started).toBe(1)
  })
})

describe('TBAR-02 countdown', () => {
  it('shows the time left, a progress bar and the goal-reached dialog', async () => {
    const { core, run } = setup()
    const user = userEvent.setup()
    await user.selectOptions(screen.getByLabelText('Mode'), '15')
    await user.click(screen.getByTestId('timer-start'))
    await run(5)
    expect(screen.getByTestId('timer-elapsed')).toHaveTextContent('10:00')
    expect(screen.getByRole('progressbar', { name: 'Countdown progress' })).toHaveAttribute(
      'aria-valuenow',
      '300'
    )
    await run(10)
    const dialog = screen.getByTestId('timer-goal')
    await user.click(within(dialog).getByTestId('goal-keep'))
    expect(screen.queryByTestId('timer-goal')).toBeNull()
    expect(core.transport.timer.view().kind).toBe('running')
    await user.click(screen.getByTestId('timer-stop'))
    expect(core.transport.timer.view().kind).toBe('idle')
  })
})

describe('TBAR-03 switch while running', () => {
  it('saves the running segment, starts the new run and toasts', async () => {
    const { core, run } = await setupTemplate('en')
    const user = userEvent.setup()
    await user.click(screen.getByTestId('timer-start'))
    const first = core.transport.timer.view()
    await run(12)
    await pick(user, 'linear')
    await user.click(screen.getByTestId('timer-start'))
    const now = core.transport.timer.view()
    expect(now.kind).toBe('running')
    expect(now.kind === 'running' && first.kind === 'running' && now.runId !== first.runId).toBe(
      true
    )
    expect(screen.getByTestId('toast')).toHaveTextContent(/Saved 12 min on/)
  })
})

describe('TBAR-03b a run started elsewhere', () => {
  it('shows the running node, not an earlier pick', async () => {
    const { core } = await setupTemplate('en')
    const user = userEvent.setup()
    await pick(user, 'linear')
    const picked = screen.getByTestId<HTMLInputElement>('timer-node').value
    const other = [...core.store.state().nodes.values()].find((n) => !picked.includes(n.title))
    expect(other).toBeDefined()
    await settle(() => core.dispatch({ t: 'timer.start', nodeId: other!.id, mode: 'stopwatch' }))
    expect(screen.getByTestId<HTMLInputElement>('timer-node').value).toContain(other!.title)
  })
})

describe('TBAR-04 node picker', () => {
  it('matches the full path in English and Chinese', async () => {
    for (const [lang, query, text] of [
      ['en', 'linear', /Linear algebra/i],
      ['zh-CN', '线性', /线性/]
    ] as const) {
      const { view } = await setupTemplate(lang)
      const user = userEvent.setup()
      const box = screen.getByTestId('timer-node')
      await user.clear(box)
      await user.type(box, query)
      const options = within(screen.getByRole('listbox')).getAllByRole('option')
      expect(options.length).toBeGreaterThan(0)
      for (const o of options) expect(o).toHaveTextContent(text)
      view.unmount()
    }
  })

  it('lists recent nodes first', async () => {
    const { run, core } = setup()
    const user = userEvent.setup()
    await user.click(screen.getByTestId('timer-node'))
    const all = within(screen.getByRole('listbox')).getAllByRole('option')
    const last = all[all.length - 1]
    await user.click(last)
    const label = last.textContent
    await user.click(screen.getByTestId('timer-start'))
    await run(2)
    await user.click(screen.getByTestId('timer-stop'))
    expect(core.transport.prefs().lastNodeId).not.toBeNull()
    await user.click(screen.getByTestId('timer-node'))
    const first = within(screen.getByRole('listbox')).getAllByRole('option')[0]
    expect(first.textContent).toBe(label)
  })
})

async function reachPrompt(run: (m: number) => Promise<void>): Promise<void> {
  await userEvent.setup().click(screen.getByTestId('timer-start'))
  await run(180)
}

describe('TBAR-05 still practicing prompt', () => {
  it('Keep leaves the timer running', async () => {
    const { core, run } = setup()
    await reachPrompt(run)
    const dialog = screen.getByTestId('timer-prompt')
    await userEvent.setup().click(within(dialog).getByTestId('prompt-keep'))
    expect(screen.queryByTestId('timer-prompt')).toBeNull()
    expect(core.transport.timer.view().kind).toBe('running')
  })
  it('Stop now commits the segment', async () => {
    const { core, run } = setup()
    const before = core.store.state().sessions.size
    await reachPrompt(run)
    await userEvent.setup().click(screen.getByTestId('prompt-stop-now'))
    expect(core.transport.timer.view().kind).toBe('idle')
    expect(core.store.state().sessions.size).toBe(before + 1)
  })
  it('Stop at HH:MM commits up to that time', async () => {
    const { core, run } = setup()
    await reachPrompt(run)
    const user = userEvent.setup()
    expect(screen.getByTestId('prompt-stop-at')).toBeDisabled()
    await user.type(screen.getByLabelText('Time you stopped'), '14:00')
    await user.click(screen.getByTestId('prompt-stop-at'))
    expect(core.transport.timer.view().kind).toBe('idle')
    const newest = [...core.store.state().sessions.values()].sort(
      (a, b) => b.startedAt - a.startedAt
    )[0]
    expect(newest.durationSec).toBe(7200)
  })
  it('is axe clean', async () => {
    const { run } = setup()
    await reachPrompt(run)
    await expectNoAxeViolations(screen.getByRole('dialog'))
  })
  it('turns "HH:MM" into the latest such instant before now', () => {
    const now = Date.UTC(2026, 2, 10, 15, 0)
    expect(instantOf('14:00', now, 0)).toBe(Date.UTC(2026, 2, 10, 14, 0))
    expect(instantOf('16:00', now, 0)).toBe(Date.UTC(2026, 2, 9, 16, 0))
    expect(instantOf('14:00', now, 120)).toBe(Date.UTC(2026, 2, 10, 12, 0))
    expect(instantOf('nope', now, 0)).toBeNull()
  })
})

describe('TBAR-06 notices', () => {
  const notice = (kind: string, params: Record<string, string | number>) => ({
    id: `n-${kind}`,
    at: 0,
    kind,
    params
  })
  const send = (core: ReturnType<typeof createTestCore>, kind: string, params = {}) => {
    act(() => {
      core.transport.emit('app:notice', notice(kind, params) as never)
    })
  }

  it('shows the recovered dialog and dismisses it', async () => {
    const { core } = setup()
    send(core, 'recovered', { sec: 1800, nodeId: 'x' })
    const d = screen.getByTestId('timer-recovered')
    expect(d).toHaveTextContent('30 minutes')
    await expectNoAxeViolations(screen.getByRole('dialog'))
    await userEvent.setup().click(within(d).getByTestId('recovered-ok'))
    expect(screen.queryByTestId('timer-recovered')).toBeNull()
  })
  it.each([
    ['en', 30, 'less than a minute'],
    ['en', 59, 'less than a minute'],
    ['en', 61, '1 minute'],
    ['en', 7200, '2 hours'],
    ['zh-CN', 30, '不到一分钟']
  ] as const)('words the recovered time (%s, %i s)', (lang, sec, text) => {
    const { core } = setup(lang)
    send(core, 'recovered', { sec, nodeId: 'x' })
    const body = screen.getByTestId('timer-recovered')
    expect(body).toHaveTextContent(text)
    expect(body).not.toHaveTextContent(/\b0 (minutes|min)|0 分钟/)
  })
  it('shows the slept dialog', async () => {
    const { core } = setup()
    send(core, 'slept', { nodeId: 'x' })
    await userEvent.setup().click(screen.getByTestId('slept-ok'))
    expect(screen.queryByTestId('timer-slept')).toBeNull()
  })
  it('offers "Add the missing time" through the manualEntry intent', async () => {
    const got = vi.fn()
    function Host(): null {
      useIntent('manualEntry', got)
      return null
    }
    const core = createTestCore({ demo: true })
    renderWithCore(
      <>
        <Host />
        <TimerBar />
      </>,
      { core }
    )
    send(core, 'missingTime', { sec: 600, nodeId: 'demo-n1' })
    await userEvent.setup().click(screen.getByTestId('missing-add'))
    expect(got).toHaveBeenCalledWith({ nodeId: 'demo-n1' })
    expect(screen.queryByTestId('timer-missing')).toBeNull()
  })
})

describe('TBAR-07 accessibility', () => {
  it('idle bar is axe clean', async () => {
    const { view } = setup()
    await expectNoAxeViolations(view.container)
  })
  it('running countdown bar is axe clean', async () => {
    const { view } = setup()
    const user = userEvent.setup()
    await user.selectOptions(screen.getByLabelText('Mode'), '25')
    await user.click(screen.getByTestId('timer-start'))
    await expectNoAxeViolations(view.container)
  })
})

describe('TBAR-08 run totals and picks across runs', () => {
  it('keeps a paused stopwatch total and announces the run total after resume', async () => {
    const { run } = setup()
    const user = userEvent.setup()
    await user.click(screen.getByTestId('timer-start'))
    await run(5)
    await user.click(screen.getByTestId('timer-pause'))
    expect(screen.getByTestId('timer-elapsed')).toHaveTextContent('05:00')
    await user.click(screen.getByTestId('timer-resume'))
    await run(1)
    expect(screen.getByTestId('timer-elapsed')).toHaveTextContent('06:00')
    expect(screen.getByTestId('live-polite')).toHaveTextContent('6 minutes of practice')
  })

  it('measures countdown progress against the whole run when the bar mounts mid-run', async () => {
    const core = createTestCore({ lang: 'en' })
    await core.dispatch({ t: 'mastery.create', title: 'AI', lang: 'en', templateId: 'ai' })
    const leaf = [...core.store.state().nodes.values()][0]
    expect(leaf).toBeDefined()
    await core.dispatch({ t: 'timer.start', nodeId: leaf.id, mode: 'countdown', targetSec: 1500 })
    for (let i = 0; i < 10; i++) {
      core.clock.advance(MIN)
      await settle(() => core.transport.tick())
    }
    mount(core)
    const bar = screen.getByRole('progressbar', { name: 'Countdown progress' })
    await waitFor(() => expect(bar).toHaveAttribute('aria-valuemax', '1500'))
    const now = Number(bar.getAttribute('aria-valuenow'))
    expect(now).toBeGreaterThanOrEqual(540)
    expect(now).toBeLessThanOrEqual(660)
  })

  it('drops a pick made while idle once another run has started and ended', async () => {
    const { core } = await setupTemplate('en')
    const user = userEvent.setup()
    await pick(user, 'linear')
    const picked = screen.getByTestId<HTMLInputElement>('timer-node').value
    const other = [...core.store.state().nodes.values()].find((n) => !picked.includes(n.title))
    await settle(() => core.dispatch({ t: 'timer.start', nodeId: other!.id, mode: 'stopwatch' }))
    await settle(() => core.dispatch({ t: 'timer.stop' }))
    expect(screen.getByTestId<HTMLInputElement>('timer-node').value).not.toBe(picked)
  })
})
