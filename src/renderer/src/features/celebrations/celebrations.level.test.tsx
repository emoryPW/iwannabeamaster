// CEL-05, CEL-07, CEL-08, CEL-10..12: level beats, the absorbed level line, skin confetti, the material beat art,
// pause on hover and the null error fallback.
import type * as React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import type { DomainEvent } from '@shared/contract'
import {
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  settle,
  type TestCore
} from '@renderer/data/testing'
import { SkinProvider } from '@renderer/skins'
import { CelebrationHost } from './CelebrationHost'
import { Ceremony, LightBeat, type ShownBeat } from './BeatViews'
import { setResultsSession, useResultsSession } from './session'
import { emitChange, makeSummary, resetEmitter } from './testkit'

type Over = Parameters<typeof makeSummary>[0]

/** A mastery root moving from `before` to `after` rolled seconds. */
function crossing(before: number, after: number): NonNullable<Over> {
  return {
    addedSec: after - before,
    path: [
      { nodeId: 'n1', title: 'Scales', beforeSec: before, afterSec: after, targetMin: 600 },
      { nodeId: 'm1', title: 'Piano', beforeSec: before, afterSec: after, targetMin: 60000 }
    ]
  }
}
const H = 3600
const toLevel2 = crossing(3 * H + 3000, 4 * H + 600)
const toLevel17 = crossing(288 * H - 600, 289 * H + 600)

async function fire(core: TestCore, events: DomainEvent[], over?: Over): Promise<void> {
  await settle(() => emitChange(core, events, makeSummary(over)))
}

beforeEach(() => {
  resetEmitter()
  setResultsSession(null)
  window.location.hash = '#/home'
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('CEL-05 a level-up alone opens Results in events mode', () => {
  it('navigates to results and keeps the level beat for the page', async () => {
    const core = createTestCore({ prefs: { resultsMode: 'events' } })
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, [], toLevel2)
    expect(window.location.hash).toBe('#/results')
    expect(screen.queryByTestId('toast')).toBeNull()
    function Probe(): React.JSX.Element {
      const kinds = useResultsSession()?.beats.map((b) => b.kind) ?? []
      return <p data-testid="kinds">{kinds.join(',')}</p>
    }
    renderWithCore(<Probe />)
    expect(screen.getByTestId('kinds')).toHaveTextContent(/^levelUp$/)
  })

  it('still toasts a session that crosses no level', async () => {
    const core = createTestCore({ prefs: { resultsMode: 'events' } })
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, [], crossing(4 * H + 600, 4 * H + 1200))
    expect(window.location.hash).toBe('#/home')
    expect(screen.getByTestId('toast')).toBeInTheDocument()
  })
})

describe('CEL-07 level text', () => {
  it('shows the banner "You reached level 17." for one level', async () => {
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, [], toLevel17)
    const banner = screen.getByTestId('celebration-toast')
    expect(banner).toHaveAttribute('data-kind', 'levelUp')
    expect(banner).toHaveAttribute('data-tier', '2')
    expect(banner).toHaveTextContent('You reached level 17.')
    expect(screen.getByTestId('live-polite')).toHaveTextContent('You reached level 17.')
  })

  it('adds the also-level line to a rank-up instead of a second beat', async () => {
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, [{ t: 'RankUp', masteryId: 'm1', from: 1, to: 2 }], toLevel2)
    const dialog = screen.getByTestId('rank-up-dialog')
    expect(within(dialog).getByTestId('celebration-level')).toHaveTextContent(
      'That also made you level 2.'
    )
    expect(screen.queryByTestId('celebration-toast')).toBeNull()
  })

  it('speaks zh-CN', async () => {
    const core = createTestCore({ lang: 'zh-CN' })
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, [], toLevel17)
    expect(screen.getByTestId('celebration-toast')).toHaveTextContent('你升到了 17 级。')
  })

  it('a multiple of 10 is a ceremony with the level stage', async () => {
    const core = createTestCore()
    renderWithCore(
      <SkinProvider skin="pixel">
        <CelebrationHost />
      </SkinProvider>,
      { core }
    )
    await fire(core, [], crossing(399 * H - 100, 400 * H + 100))
    const dialog = await screen.findByTestId('rank-up-dialog')
    expect(dialog).toHaveTextContent('You reached level 20.')
    expect(within(dialog).getByRole('img', { name: 'Level 20' })).toBeInTheDocument()
  })
})

describe('CEL-08 confetti follows the skin', () => {
  async function banner(skinned: boolean): Promise<void> {
    const core = createTestCore()
    const host = <CelebrationHost />
    renderWithCore(skinned ? <SkinProvider skin="pixel">{host}</SkinProvider> : host, { core })
    await fire(core, [], toLevel17)
  }

  it('uses the confetti the skin registers (art px size) and Confetti otherwise', async () => {
    await banner(true)
    expect(screen.getByTestId('confetti')).toHaveAttribute('width', '192')
    cleanup()
    resetEmitter()
    await banner(false)
    expect(screen.getByTestId('confetti')).toHaveAttribute('width', '320')
  })
})

describe('CEL-10 material beat art', () => {
  const material: DomainEvent = { t: 'materialUp', badge: 'focus', from: 0, to: 4, count: 50 }

  it('draws the MaterialBadge for the material reached', async () => {
    const core = createTestCore()
    renderWithCore(
      <SkinProvider skin="pixel">
        <CelebrationHost />
      </SkinProvider>,
      { core }
    )
    await fire(core, [material])
    const dialog = await screen.findByTestId('rank-up-dialog')
    const badge = await within(dialog).findByTestId('material-badge')
    expect(badge).toHaveAttribute('data-art', 'crystal')
    expect(badge).toHaveAttribute('aria-label', 'Crystal')
    expect(badge).toHaveAttribute('data-size', 'stage')
    expect(within(badge).getByTestId('material-emblem')).toHaveAttribute(
      'data-emblem',
      'glyph.hourglass'
    )
    expect(dialog).toHaveTextContent('is now Crystal')
  })

  it('is a static base under Reduce Motion and text only in Quiet', async () => {
    const calm = createTestCore({ prefs: { reduceMotion: 'on' } })
    renderWithCore(
      <SkinProvider skin="pixel">
        <CelebrationHost />
      </SkinProvider>,
      { core: calm }
    )
    await fire(calm, [material])
    const badge = await screen.findByTestId('material-badge')
    expect(badge).toHaveAttribute('data-mode', 'static')
    expect(document.querySelector('canvas')).toBeNull()
    cleanup()
    resetEmitter()
    const quiet = createTestCore({ prefs: { quiet: true } })
    renderWithCore(<CelebrationHost />, { core: quiet })
    await fire(quiet, [material])
    const dialog = screen.getByTestId('rank-up-dialog')
    expect(dialog.querySelector('[data-presentation]')).toHaveAttribute('data-presentation', 'text')
    expect(within(dialog).queryByRole('img')).toBeNull()
  })

  it('is listed by Results like any other beat', async () => {
    const core = createTestCore({ prefs: { resultsMode: 'events' } })
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, [material])
    expect(window.location.hash).toBe('#/results')
  })
})

describe('CEL-11 light beats pause while hovered or focused', () => {
  it('keeps a toast past its lifetime while the pointer is over it', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    await fire(core, [{ t: 'AchievementUnlocked', key: 'FIRST_WISH' }])
    const toast = screen.getByTestId('achievement-toast')
    act(() => void vi.advanceTimersByTime(3000))
    fireEvent.pointerEnter(toast)
    act(() => void vi.advanceTimersByTime(10_000))
    expect(screen.getByTestId('achievement-toast')).toBeInTheDocument()
    fireEvent.pointerLeave(toast)
    act(() => void vi.advanceTimersByTime(1900))
    expect(screen.getByTestId('achievement-toast')).toBeInTheDocument()
    act(() => void vi.advanceTimersByTime(200))
    expect(screen.queryByTestId('achievement-toast')).toBeNull()
  })
})

describe('CEL-12 error boundary', () => {
  it('renders nothing instead of taking the host down when a beat fails to draw', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const core = createTestCore()
    renderWithCore(<CelebrationHost />, { core })
    const bad = { beat: null } as unknown as ShownBeat
    expect(() => renderWithCore(<LightBeat shown={bad} onDismiss={() => undefined} />)).toThrow()
    expect(() => renderWithCore(<Ceremony shown={bad} onSkip={() => undefined} />)).toThrow()
    // Inside the host a failing sprite is swallowed: a good beat after it still shows.
    await fire(core, [{ t: 'AchievementUnlocked', key: 'FIRST_WISH' }])
    expect(screen.getByTestId('achievement-toast')).toBeInTheDocument()
    err.mockRestore()
  })
})

describe('CEL-06b axe with a banner and a ceremony', () => {
  it('has no violations with both on screen', async () => {
    const core = createTestCore()
    const { container } = renderWithCore(<CelebrationHost />, { core })
    await fire(core, [{ t: 'RankUp', masteryId: 'm1', from: 1, to: 2 }], toLevel17)
    await fire(core, [{ t: 'AchievementUnlocked', key: 'FIRST_WISH' }])
    expect(screen.getByTestId('rank-up-dialog')).toBeInTheDocument()
    await expectNoAxeViolations(container)
    await expectNoAxeViolations(document.body)
  })
})
