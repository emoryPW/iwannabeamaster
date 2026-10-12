// CEL-01..08: the CelebrationHost (toasts, merges, ceremonies, Reduce Motion, Quiet, sfx, skip, resultsMode).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { getDefinitions } from '@shared/achievements'
import type { DomainEvent } from '@shared/contract'
import {
  createFakeAudio,
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  settle,
  TEST_NOW,
  type TestCore
} from '@renderer/data/testing'
import { setCelebrationAudio } from './audio'
import { CelebrationHost } from './CelebrationHost'
import { setResultsSession } from './session'
import { emitChange, makeSummary, resetEmitter } from './testkit'

const unlock = (...keys: string[]): DomainEvent[] =>
  keys.map((key) => ({ t: 'AchievementUnlocked', key }))
const nameOf = (key: string, lang: 'en' | 'zh-CN' = 'en'): string =>
  getDefinitions().find((d) => d.key === key)?.name[lang] ?? key

async function fire(
  core: TestCore,
  events: DomainEvent[],
  summary?: ReturnType<typeof makeSummary>
) {
  await settle(() => emitChange(core, events, summary))
}

beforeEach(() => {
  resetEmitter()
  setResultsSession(null)
  window.location.hash = '#/home'
})
afterEach(() => {
  cleanup()
  setCelebrationAudio(null)
  vi.useRealTimers()
})

describe('CEL-01 achievement toast', () => {
  it('renders a localized achievement-toast for an unlock', async () => {
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, unlock('FIRST_WISH'))
    const toast = screen.getByTestId('achievement-toast')
    expect(toast).toHaveTextContent(`Unlocked: ${nameOf('FIRST_WISH')}`)
    expect(screen.getByTestId('live-polite')).toHaveTextContent(nameOf('FIRST_WISH'))
  })

  it('speaks zh-CN', async () => {
    const core = createTestCore({ lang: 'zh-CN' })
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, unlock('FIRST_WISH'))
    expect(screen.getByTestId('achievement-toast')).toHaveTextContent(
      `解锁成就：${nameOf('FIRST_WISH', 'zh-CN')}`
    )
  })
})

describe('CEL-02 queue and merge', () => {
  it('shows a few unlocks side by side and folds many into one Digest', async () => {
    const singles = getDefinitions()
      .filter((d) => d.n === null && d.tier === 1)
      .map((d) => d.key)
    expect(singles.length).toBeGreaterThanOrEqual(5)
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, unlock(singles[0] ?? '', singles[1] ?? ''))
    expect(screen.getAllByTestId('achievement-toast')).toHaveLength(2)
    await fire(core, unlock(...singles.slice(2, 6)))
    const digest = screen
      .getAllByTestId('achievement-toast')
      .filter((el) => el.dataset.kind === 'digest')
    expect(digest).toHaveLength(1)
    expect(digest[0]).toHaveTextContent('things worth noting')
  })

  it('STREAK_1 to STREAK_5 unlocked together make one toast for the highest rung', async () => {
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, unlock('STREAK_1', 'STREAK_2', 'STREAK_3', 'STREAK_4', 'STREAK_5'))
    const toasts = [
      ...screen.queryAllByTestId('achievement-toast'),
      ...screen.queryAllByTestId('rank-up-dialog')
    ]
    expect(toasts).toHaveLength(1)
    expect(toasts[0]).toHaveTextContent(nameOf('STREAK_5'))
  })
})

describe('CEL-03 ceremony', () => {
  const rankUp: DomainEvent[] = [{ t: 'RankUp', masteryId: 'm', from: 2, to: 3 }]

  async function withMastery(): Promise<{ core: TestCore; id: string }> {
    const core = createTestCore()
    await core.dispatch({ t: 'mastery.create', title: 'Piano', lang: 'en', why: 'For my mother' })
    const root = core.store.toSaveData().nodes.find((n) => n.parentId === null)
    return { core, id: root?.id ?? '' }
  }

  it('a rank-up opens rank-up-dialog with the sigil and the root why; Skip closes it', async () => {
    const { core, id } = await withMastery()
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, [{ t: 'RankUp', masteryId: id, from: 2, to: 3 }])
    const dialog = screen.getByTestId('rank-up-dialog')
    expect(dialog).toHaveTextContent('You reached Apprentice')
    expect(screen.getByTestId('celebration-why')).toHaveTextContent('For my mother')
    expect(within(dialog).getByRole('img', { name: /Rank sigil/ })).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('celebration-skip'))
    expect(screen.queryByTestId('rank-up-dialog')).toBeNull()
  })

  it('a streak ceremony draws the flame, an hours one the sigil', async () => {
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    const streak = getDefinitions().find((d) => d.family === 'STREAK' && d.tier >= 3)
    expect(streak).toBeDefined()
    await fire(core, unlock(streak?.key ?? ''))
    expect(
      within(screen.getByTestId('rank-up-dialog')).getByRole('img', { name: /Chain flame/ })
    ).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('celebration-skip'))
    const hours = getDefinitions().find((d) => d.family === 'HOURS' && d.tier >= 3)
    await fire(core, unlock(hours?.key ?? ''))
    expect(
      within(screen.getByTestId('rank-up-dialog')).getByRole('img', { name: hours?.name.en ?? '' })
    ).toBeInTheDocument()
  })

  it('heavy beats play one at a time and advance after their duration', () => {
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    vi.useFakeTimers()
    act(() => emitChange(core, [...rankUp, { t: 'RankUp', masteryId: 'n', from: 0, to: 2 }]))
    expect(screen.getAllByTestId('rank-up-dialog')).toHaveLength(1)
    const first = screen.getByTestId('rank-up-dialog').textContent
    act(() => void vi.advanceTimersByTime(4000))
    expect(screen.getAllByTestId('rank-up-dialog')).toHaveLength(1)
    expect(screen.getByTestId('rank-up-dialog').textContent).not.toBe(first)
    act(() => void vi.advanceTimersByTime(4000))
    expect(screen.queryByTestId('rank-up-dialog')).toBeNull()
  })

  it('caps the ceremony queue at three across separate changes', () => {
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    vi.useFakeTimers()
    for (let i = 0; i < 5; i++) {
      act(() => emitChange(core, [{ t: 'RankUp', masteryId: `m${i}`, from: 1, to: 2 }]))
    }
    expect(screen.getByTestId('rank-up-dialog')).toBeInTheDocument()
    let shown = 0
    while (screen.queryByTestId('rank-up-dialog')) {
      shown++
      act(() => void vi.advanceTimersByTime(4000))
      if (shown > 10) break
    }
    expect(shown).toBe(3)
  })

  it('a daily target for another day names that day', async () => {
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, [{ t: 'DailyTargetMet', day: '2001-02-03' }])
    expect(screen.getByTestId('celebration-host')).toHaveTextContent(/Feb 3, 2001/)
    expect(screen.getByTestId('celebration-host')).not.toHaveTextContent('Today counts')
  })

  it('the final rank is a T4 grand beat with the gold flag', async () => {
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, [{ t: 'RankUp', masteryId: 'm', from: 10, to: 11 }])
    const dialog = screen.getByTestId('rank-up-dialog')
    expect(dialog.querySelector('[data-tier="4"]')).toHaveAttribute('data-gold', 'true')
    // The default (pixel) skin declares celebration.heroLabel: the grand art reads "hero", not "bonsai".
    expect(within(dialog).queryByRole('img', { name: /bonsai/i })).toBeNull()
  })

  it('toasts leave after their duration', () => {
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    vi.useFakeTimers()
    act(() => emitChange(core, unlock('FIRST_WISH')))
    expect(screen.getByTestId('achievement-toast')).toBeInTheDocument()
    act(() => void vi.advanceTimersByTime(5000))
    expect(screen.queryByTestId('achievement-toast')).toBeNull()
  })
})

describe('CEL-04 Reduce Motion and Quiet', () => {
  it('Reduce Motion gives static cards with a 150 ms fade and no particles', async () => {
    const core = createTestCore({ prefs: { reduceMotion: 'on' } })
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, [{ t: 'RankUp', masteryId: 'm', from: 2, to: 3 }, ...unlock('FIRST_WISH')])
    const toast = screen.getByTestId('achievement-toast')
    expect(toast).toHaveAttribute('data-presentation', 'card')
    expect(toast.style.animationDuration).toBe('150ms')
    const card = screen.getByTestId('rank-up-dialog').querySelector('[data-kind="rankUp"]')
    expect(card).toHaveAttribute('data-presentation', 'card')
    expect(card).not.toHaveAttribute('data-gold')
    expect(document.querySelector('canvas')).toBeNull()
  })

  it('Quiet is text only and silent', async () => {
    const audio = createFakeAudio()
    setCelebrationAudio(audio.engine)
    const core = createTestCore({ prefs: { quiet: true, sound: true } })
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, [{ t: 'RankUp', masteryId: 'm', from: 2, to: 3 }, ...unlock('FIRST_WISH')])
    expect(screen.getByTestId('achievement-toast')).toHaveAttribute('data-presentation', 'text')
    const card = screen.getByTestId('rank-up-dialog').querySelector('[data-kind="rankUp"]')
    expect(card).toHaveAttribute('data-presentation', 'text')
    expect(within(screen.getByTestId('rank-up-dialog')).queryByRole('img')).toBeNull()
    expect(audio.started).toBe(0)
  })

  it('plays a cue when sound is on and stays silent when it is off', async () => {
    const audio = createFakeAudio()
    setCelebrationAudio(audio.engine)
    const on = createTestCore({ prefs: { sound: true } })
    const view = renderWithCore(<CelebrationHost />, { core: on })
    await fire(on, unlock('FIRST_WISH'))
    expect(audio.started).toBe(1)
    view.unmount()
    resetEmitter()
    const off = createTestCore({ prefs: { sound: false } })
    renderWithCore(<CelebrationHost />, { core: off })
    await fire(off, unlock('FIRST_WISH'))
    expect(audio.started).toBe(1)
  })
})

describe('CEL-05 resultsMode', () => {
  const plan = {
    day: '2026-03-10',
    blocks: 3,
    metBefore: 1,
    metAfter: 2,
    plannedSec: 5400,
    doneBeforeSec: 1800,
    doneAfterSec: 3600
  }
  const quietDay: DomainEvent[] = [
    { t: 'SessionCommitted', sessionId: 's', nodeId: 'n', masteryId: 'm', sec: 600, credited: true }
  ]

  it('events: a beat opens the screen; a plain session toasts the added minutes and the plan', async () => {
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, quietDay, makeSummary({ addedSec: 12 * 60, plan }))
    expect(window.location.hash).toBe('#/home')
    expect(screen.getByTestId('toast')).toHaveTextContent('+12 min. Plan: 2 of 3 blocks')
    await fire(core, [...quietDay, { t: 'DailyTargetMet', day: '2026-03-10' }], makeSummary())
    expect(window.location.hash).toBe('#/results')
  })

  it('events without a plan toast just the minutes', async () => {
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, quietDay, makeSummary({ addedSec: 75 * 60 }))
    expect(screen.getByTestId('toast')).toHaveTextContent('+1 h 15 min')
  })

  it('always opens the screen even without a beat', async () => {
    const core = createTestCore({ prefs: { resultsMode: 'always' } })
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, quietDay, makeSummary())
    expect(window.location.hash).toBe('#/results')
    expect(screen.queryByTestId('toast')).toBeNull()
  })

  it('never opens no screen but still shows the compact toast, and the beats play', async () => {
    const core = createTestCore({ prefs: { resultsMode: 'never' } })
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, [...quietDay, ...unlock('FIRST_WISH')], makeSummary())
    expect(window.location.hash).toBe('#/home')
    expect(screen.getByTestId('toast')).toBeInTheDocument()
    expect(screen.getByTestId('achievement-toast')).toBeInTheDocument()
  })

  it('a real manual entry flows through the core to the compact toast with the plan text', async () => {
    const core = createTestCore({ demo: true })
    const leaf = [...core.store.toSaveData().nodes].find((n) => n.parentId !== null)
    expect(leaf).toBeDefined()
    const day = new Date(TEST_NOW).toISOString().slice(0, 10)
    await core.dispatch({ t: 'plan.create', nodeId: leaf?.id ?? '', day, plannedMin: 15 })
    await core.dispatch({ t: 'plan.create', nodeId: leaf?.id ?? '', day, plannedMin: 15 })
    renderWithCore(<CelebrationHost />, { core, prefs: undefined })
    await settle(() =>
      core.dispatch({
        t: 'session.addManual',
        nodeId: leaf?.id ?? '',
        startedAt: TEST_NOW - 20 * 60_000,
        durationSec: 900
      })
    )
    expect(window.location.hash).toBe('#/home')
    expect(screen.getByTestId('toast')).toHaveTextContent(/\+15 min\. Plan: \d+ of \d+ blocks/)
  })
})

describe('CEL-06 accessibility', () => {
  it('has no axe violations with a toast and a ceremony on screen', async () => {
    const core = createTestCore()
    const { container } = renderWithCore(<CelebrationHost />, { core })
    await fire(core, [{ t: 'RankUp', masteryId: 'm', from: 2, to: 3 }, ...unlock('FIRST_WISH')])
    await expectNoAxeViolations(container)
    await expectNoAxeViolations(screen.getByTestId('rank-up-dialog'))
  })
})

describe('CEL-09 held changes while a timer runs', () => {
  const view = (kind: 'idle' | 'running', nodeId = 'n1') =>
    kind === 'idle'
      ? ({ kind: 'idle' } as const)
      : ({
          kind: 'running',
          runId: 'r1',
          nodeId,
          mode: 'stopwatch',
          targetSec: null,
          elapsedSec: 0,
          startedAt: TEST_NOW,
          promptDue: false
        } as const)
  const emitView = (core: TestCore, v: ReturnType<typeof view>): void =>
    core.transport.emit('timer:view', v)

  it('a node switch (idle then running) neither navigates nor toasts; a lasting idle presents', async () => {
    const core = createTestCore({ prefs: { resultsMode: 'always' } })
    renderWithCore(<CelebrationHost />, { core })
    await settle(() => emitView(core, view('running')))
    await fire(core, [], makeSummary())
    vi.useFakeTimers()
    act(() => emitView(core, view('idle')))
    act(() => void vi.advanceTimersByTime(100))
    act(() => emitView(core, view('running', 'n2')))
    act(() => void vi.advanceTimersByTime(2000))
    expect(window.location.hash).toBe('#/home')
    act(() => emitView(core, view('idle')))
    act(() => void vi.advanceTimersByTime(600))
    expect(window.location.hash).toBe('#/results')
  })

  it('a manual entry for another node is shown at once, not merged', async () => {
    const core = createTestCore({ prefs: { resultsMode: 'always' } })
    renderWithCore(<CelebrationHost />, { core })
    await settle(() => emitView(core, view('running')))
    await fire(core, [], makeSummary({ nodeId: 'other', masteryId: 'm2' }))
    expect(window.location.hash).toBe('#/results')
  })
})
