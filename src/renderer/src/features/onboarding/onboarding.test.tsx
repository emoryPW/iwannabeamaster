// ONB-01..07: the onboarding wizard, first-run flow, suffix stripping, IME, prior experience, host, zh-CN, axe.
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { DomainEvent } from '@shared/contract'
import { createRouter } from '@renderer/app/router'
import { emitIntent, useDomainEvents } from '@renderer/data'
import {
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  type TestCore
} from '@renderer/data/testing'
import HomePage from '../home'
import NewMasteryHost from './host'
import OnboardingPage from './index'
import { Planting, PLANTING_MS } from './Planting'
import { stripMasterSuffix, suggestTemplate } from './templates'

const router = createRouter({ routes: { home: HomePage, onboarding: OnboardingPage } })

function App(): React.JSX.Element {
  return (
    <router.Provider>
      <router.Outlet />
    </router.Provider>
  )
}

beforeEach(() => {
  window.location.hash = '#/onboarding'
})
afterEach(() => {
  window.location.hash = ''
})

const roots = (core: TestCore): string[] =>
  [...core.store.state().nodes.values()].filter((n) => n.parentId === null).map((n) => n.title)

describe('ONB-01 templates and preview', () => {
  it('the AI preview shows a 10,000 h root, Math 1,000 h and Computer Science 1,500 h', async () => {
    const user = userEvent.setup()
    renderWithCore(<App />)
    await user.type(await screen.findByTestId('onboarding-name'), 'AI')
    expect(screen.getByTestId('onboarding-template-ai')).toHaveAttribute('aria-pressed', 'true')
    const preview = screen.getByTestId('onboarding-preview')
    expect(within(screen.getByTestId('preview-root')).getByText('10,000 h')).toBeInTheDocument()
    expect(within(screen.getByTestId('preview-math')).getByText('1,000 h')).toBeInTheDocument()
    expect(within(screen.getByTestId('preview-cs')).getByText('1,500 h')).toBeInTheDocument()
    expect(preview).toHaveTextContent('Computer Science')
  })

  it('template buttons carry the templates.pick accessible name', async () => {
    renderWithCore(<App />)
    const blank = await screen.findByTestId('onboarding-template-blank')
    expect(blank).toHaveAccessibleName('Pick Blank')
    expect(screen.getByTestId('onboarding-template-ai')).toHaveAccessibleName(/^Pick /)
  })

  it('the too-short hint interpolates the minimum', async () => {
    const user = userEvent.setup()
    renderWithCore(<App />)
    await user.type(await screen.findByTestId('onboarding-name'), 'G')
    expect(screen.getByTestId('onboarding-short')).toHaveTextContent(
      'A name needs at least 2 characters.'
    )
  })

  it('keywords preselect: AI, 人工智能 and 机器学习 select the AI template', () => {
    for (const word of ['AI', 'ai', '人工智能', '机器学习', 'Machine learning']) {
      expect(suggestTemplate(word)).toBe('ai')
    }
    expect(suggestTemplate('Guitar')).toBe('music')
    expect(suggestTemplate('Japanese')).toBe('language')
    expect(suggestTemplate('Pottery')).toBeNull()
    expect(suggestTemplate('')).toBeNull()
  })

  it('a manual pick wins over later keywords; Blank previews just the goal', async () => {
    const user = userEvent.setup()
    renderWithCore(<App />)
    await user.click(await screen.findByTestId('onboarding-template-drawing'))
    await user.type(screen.getByTestId('onboarding-name'), 'AI')
    expect(screen.getByTestId('onboarding-template-drawing')).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await user.click(screen.getByTestId('onboarding-template-blank'))
    expect(screen.getByTestId('onboarding-preview')).toHaveTextContent('Just the goal')
  })
})

describe('ONB-02 first run in 6 clicks or fewer', () => {
  it('goes from an empty profile to a running timer on the first leaf', async () => {
    const core = createTestCore()
    const base = userEvent.setup()
    let clicks = 0
    const click = async (el: Element): Promise<void> => {
      clicks++
      await base.click(el)
    }
    renderWithCore(<App />, { core })
    await base.type(await screen.findByTestId('onboarding-name'), 'AI')
    await click(screen.getByTestId('onboarding-plant'))
    await click(await screen.findByTestId('onboarding-skip'))
    await click(await screen.findByTestId('first-start'))
    await waitFor(() => expect(core.transport.timer.view().kind).toBe('running'))
    const view = core.transport.timer.view()
    if (view.kind !== 'running') throw new Error('not running')
    expect(core.store.state().nodes.get(view.nodeId)?.title).toBe('Chapter 3 exercises')
    expect(clicks).toBeLessThanOrEqual(6)
    const state = core.store.state()
    expect(state.marks.firstRunDone).toBeDefined()
    expect(state.settings.dailyTargetMin).toBe(30)
    expect(window.location.hash).toBe('#/home')
  })

  it('Blank starts the timer on the root', async () => {
    const core = createTestCore()
    const user = userEvent.setup()
    renderWithCore(<App />, { core })
    await user.type(await screen.findByTestId('onboarding-name'), 'Pottery')
    await user.click(screen.getByTestId('onboarding-plant'))
    await user.click(await screen.findByTestId('onboarding-skip'))
    await user.click(await screen.findByTestId('first-start'))
    await waitFor(() => expect(core.transport.timer.view().kind).toBe('running'))
    const view = core.transport.timer.view()
    if (view.kind !== 'running') throw new Error('not running')
    expect(core.store.state().nodes.get(view.nodeId)?.parentId).toBeNull()
  })

  it('daily pace and why are saved from More options', async () => {
    const core = createTestCore()
    const user = userEvent.setup()
    renderWithCore(<App />, { core })
    await user.type(await screen.findByTestId('onboarding-name'), 'Go')
    await user.click(screen.getByTestId('onboarding-more'))
    await user.click(screen.getByTestId('onboarding-pace-60'))
    await user.type(screen.getByTestId('onboarding-why'), 'for the joy of it')
    await user.click(screen.getByTestId('onboarding-plant'))
    await user.click(await screen.findByTestId('onboarding-skip'))
    await screen.findByTestId('first-start')
    expect(core.store.state().settings.dailyTargetMin).toBe(60)
    const root = [...core.store.state().nodes.values()].find((n) => n.parentId === null)
    expect(root?.note).toBe('for the joy of it')
  })

  it('the planting animation lasts at most 2 s and ends by itself', () => {
    expect(PLANTING_MS).toBeLessThanOrEqual(2000)
    vi.useFakeTimers()
    try {
      const done = vi.fn()
      render(<Planting seed="x" reduced={false} onDone={done} />)
      expect(done).not.toHaveBeenCalled()
      act(() => {
        vi.advanceTimersByTime(PLANTING_MS + 50)
      })
      expect(done).toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('ONB-03 suffix stripping', () => {
  it('strips a trailing master or 大师', () => {
    expect(stripMasterSuffix('piano master')).toBe('piano')
    expect(stripMasterSuffix('Piano Master  ')).toBe('Piano')
    expect(stripMasterSuffix('钢琴大师')).toBe('钢琴')
    expect(stripMasterSuffix('master')).toBe('master')
    expect(stripMasterSuffix('grandmaster')).toBe('grandmaster')
    expect(stripMasterSuffix('Go')).toBe('Go')
  })

  it('the created mastery keeps the stripped name and the hint says so', async () => {
    const core = createTestCore()
    const user = userEvent.setup()
    renderWithCore(<App />, { core })
    await user.type(await screen.findByTestId('onboarding-name'), 'piano master')
    expect(screen.getByTestId('onboarding-stripped')).toHaveTextContent(
      'Typed "piano master"? We\'ll keep "piano".'
    )
    await user.click(screen.getByTestId('onboarding-plant'))
    await user.click(await screen.findByTestId('onboarding-skip'))
    await screen.findByTestId('first-start')
    expect(roots(core)).toEqual(['piano'])
  })
})

describe('ONB-04 IME safety', () => {
  it('Enter during composition does not submit; a plain Enter does', async () => {
    const core = createTestCore()
    renderWithCore(<App />, { core })
    const input = await screen.findByTestId('onboarding-name')
    fireEvent.change(input, { target: { value: '吉他' } })
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true })
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 })
    await act(() => Promise.resolve())
    expect(roots(core)).toEqual([])
    expect(screen.queryByTestId('onboarding-planting')).toBeNull()
    fireEvent.keyDown(input, { key: 'Enter' })
    await waitFor(() => expect(roots(core)).toEqual(['吉他']))
  })
})

describe('ONB-05 prior experience is progress-only', () => {
  it('adds baseline hours with no rank-up ceremony and no results screen', async () => {
    const core = createTestCore()
    const user = userEvent.setup()
    const events: DomainEvent[] = []
    function Spy(): null {
      useDomainEvents((e) => events.push(...e))
      return null
    }
    renderWithCore(
      <>
        <Spy />
        <App />
      </>,
      { core }
    )
    await user.type(await screen.findByTestId('onboarding-name'), 'AI')
    await user.click(screen.getByTestId('onboarding-more'))
    expect(
      screen.getByText('Hours you already have. They raise your rank and level, nothing else.')
    ).toBeInTheDocument()
    await user.type(screen.getByTestId('onboarding-prior'), '200')
    await user.click(screen.getByTestId('onboarding-plant'))
    await user.click(await screen.findByTestId('onboarding-skip'))
    await screen.findByTestId('first-start')
    const state = core.store.state()
    const baseline = [...state.sessions.values()].filter((s) => s.source === 'baseline')
    expect(baseline.map((s) => s.durationSec)).toEqual([200 * 3600])
    expect(baseline.every((s) => s.credit === 'progress')).toBe(true)
    expect(events.filter((e) => e.t === 'RankUp')).toEqual([])
    expect(events.filter((e) => e.t === 'AchievementUnlocked' && /HOURS|RANK/.test(e.key))).toEqual(
      []
    )
    expect(Object.keys(state.marks).some((k) => k.startsWith('rankCelebrated:'))).toBe(true)
    expect(window.location.hash).not.toContain('results')
  })

  it('refuses out-of-range hours', async () => {
    const user = userEvent.setup()
    renderWithCore(<App />)
    await user.type(await screen.findByTestId('onboarding-name'), 'AI')
    await user.click(screen.getByTestId('onboarding-more'))
    await user.type(screen.getByTestId('onboarding-prior'), '20000')
    expect(screen.getByTestId('onboarding-plant')).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent('0 to 10,000')
  })
})

describe('ONB-06 newMastery host', () => {
  it('opens a dialog on the intent and creates a mastery without planting', async () => {
    const core = createTestCore()
    await core.dispatch({ t: 'meta.mark', key: 'firstRunDone' })
    const user = userEvent.setup()
    window.location.hash = '#/home'
    renderWithCore(<NewMasteryHost />, { core })
    expect(screen.queryByTestId('new-mastery-dialog')).toBeNull()
    act(() => {
      emitIntent('newMastery')
    })
    const dialog = await screen.findByTestId('new-mastery-dialog')
    expect(within(dialog).queryByTestId('onboarding-pace-60')).toBeNull()
    await user.type(within(dialog).getByTestId('onboarding-name'), 'Rust')
    await user.click(within(dialog).getByTestId('onboarding-plant'))
    await waitFor(() => expect(roots(core)).toEqual(['Rust']))
    await waitFor(() => expect(screen.queryByTestId('new-mastery-dialog')).toBeNull())
    expect(window.location.hash).toMatch(/^#\/mastery\//)
  })
})

describe('ONB-07 zh-CN and axe', () => {
  it('renders the Chinese sentence and templates without raw keys', async () => {
    const { container } = renderWithCore(<App />, { lang: 'zh-CN' })
    await screen.findByTestId('onboarding-name')
    expect(screen.getByText('我想成为')).toBeInTheDocument()
    expect(screen.getByText('大师')).toBeInTheDocument()
    expect(container.textContent ?? '').not.toMatch(/\bonboarding\.[a-z]/i)
    fireEvent.change(screen.getByTestId('onboarding-name'), { target: { value: '人工智能' } })
    expect(screen.getByTestId('onboarding-template-ai')).toHaveAttribute('aria-pressed', 'true')
    expect(within(screen.getByTestId('preview-math')).getByText('1,000 小时')).toBeInTheDocument()
  })

  it('has no axe violations (options open)', async () => {
    const { container } = renderWithCore(<App />)
    await screen.findByTestId('onboarding-name')
    fireEvent.click(screen.getByTestId('onboarding-more'))
    await expectNoAxeViolations(container)
  })
})
