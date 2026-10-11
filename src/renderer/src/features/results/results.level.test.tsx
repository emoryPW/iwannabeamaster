// RES-05..07: the Level window, the zoom rows and Reduce Motion (final state, no timers, no ticks).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, screen, within } from '@testing-library/react'
import { deltaPoints, resultsZoom } from '@core/views/questResults'
import { resultsView } from '@core/views'
import { createFakeAudio, createTestCore, renderWithCore } from '@renderer/data/testing'
import { setCelebrationAudio } from '../celebrations/audio'
import { setResultsSession } from '../celebrations/session'
import { makeSummary } from '../celebrations/testkit'
import ResultsPage from './index'

type Over = Parameters<typeof makeSummary>[0]

function show(over: Over = {}): void {
  act(() => setResultsSession({ summary: makeSummary(over), beats: [] }))
}

/** A path whose mastery root moves from `before` to `after` rolled seconds. */
function rootPath(before: number, after: number): NonNullable<Over> {
  return {
    addedSec: after - before,
    path: [
      { nodeId: 'n1', title: 'Scales', beforeSec: before, afterSec: after, targetMin: 600 },
      { nodeId: 'm1', title: 'Piano', beforeSec: before, afterSec: after, targetMin: 60000 }
    ]
  }
}

beforeEach(() => setResultsSession(null))
afterEach(() => {
  cleanup()
  setCelebrationAudio(null)
  vi.useRealTimers()
})

describe('RES-05 level window', () => {
  it('shows the level numbers of the session and no banner without a level', () => {
    show()
    renderWithCore(<ResultsPage />)
    const level = screen.getByTestId('results-level')
    expect(level).toHaveTextContent('Lv 1')
    expect(level).toHaveTextContent('107 of 180 XP')
    expect(level).toHaveTextContent('+47 XP')
    expect(level).toHaveTextContent('1.7 h of 3.0 h into this level')
    const bar = within(screen.getByTestId('results-level-bar')).getByRole('progressbar')
    expect(bar).toHaveAttribute('aria-valuenow', '107')
    expect(bar).toHaveAttribute('aria-valuemax', '180')
    expect(screen.getByTestId('results-level-root')).not.toHaveAttribute('data-levelup')
    expect(screen.queryByTestId('results-level-banner')).toBeNull()
  })

  it('announces a level reached in this change with a banner and data-levelup', () => {
    show(rootPath(14_000, 14_000 + 47 * 60))
    renderWithCore(<ResultsPage />)
    expect(screen.getByTestId('results-level-root')).toHaveAttribute('data-levelup', 'true')
    expect(screen.getByTestId('results-level-banner')).toHaveTextContent('You reached level 2.')
    expect(screen.getByTestId('results-level')).toHaveTextContent('Lv 2')
  })

  it('says how many levels were crossed', () => {
    show(rootPath(3 * 3600, 10 * 3600))
    renderWithCore(<ResultsPage />)
    expect(screen.getByTestId('results-level-banner')).toHaveTextContent(
      'You moved from level 1 to level 3.'
    )
  })
})

describe('RES-06 zoom rows', () => {
  it('prints the delta of the displayed values for each scale', () => {
    const summary = makeSummary(rootPath(44_823, 44_823 + 45 * 60))
    act(() => setResultsSession({ summary, beats: [] }))
    renderWithCore(<ResultsPage />)
    for (const row of resultsZoom(resultsView(summary))) {
      const d = deltaPoints(row.beforePct, row.afterPct, row.decimals)
      const shown = d.delta.toFixed(row.decimals)
      expect(screen.getByTestId(`results-delta-${row.kind}`)).toHaveTextContent(`+${shown}`)
    }
    expect(within(screen.getByTestId('results-zoom-level')).getByRole('progressbar')).toBeVisible()
  })

  it('prints the tiny case when the shown values do not move', () => {
    show(rootPath(36_000, 36_030))
    renderWithCore(<ResultsPage />)
    expect(screen.getByTestId('results-delta-master')).toHaveTextContent('+less than 0.01')
  })

  it('counts across the boundary when a level was crossed (never a negative delta)', () => {
    show(rootPath(14_000, 14_000 + 47 * 60))
    renderWithCore(<ResultsPage />)
    const chip = screen.getByTestId('results-delta-level').textContent ?? ''
    expect(chip).toMatch(/^\+\d+\.\d$/)
  })

  it('has no rank row at Master', () => {
    show({ ...rootPath(36_000, 36_600), rank: { before: 11, after: 11 } })
    renderWithCore(<ResultsPage />)
    expect(screen.queryByTestId('results-zoom-rank')).toBeNull()
    expect(screen.getByTestId('results-zoom-master')).toBeInTheDocument()
  })
})

describe('RES-07 motion', () => {
  it('ticks at most 12 times while the fill runs when sound is on', () => {
    vi.useFakeTimers()
    const audio = createFakeAudio()
    setCelebrationAudio(audio.engine)
    show(rootPath(0, 20 * 3600))
    renderWithCore(<ResultsPage />, { core: createTestCore({ prefs: { sound: true } }) })
    expect(screen.getByTestId('results-level-bar')).toHaveAttribute('data-anim')
    act(() => void vi.advanceTimersByTime(4000))
    expect(audio.started).toBeGreaterThan(0)
    expect(audio.started).toBeLessThanOrEqual(12)
  })

  it('stays silent in Quiet mode', () => {
    vi.useFakeTimers()
    const audio = createFakeAudio()
    setCelebrationAudio(audio.engine)
    show()
    renderWithCore(<ResultsPage />, {
      core: createTestCore({ prefs: { sound: true, quiet: true } })
    })
    act(() => void vi.advanceTimersByTime(4000))
    expect(audio.started).toBe(0)
  })

  it('under Reduce Motion shows the final state with no animation and no ticks', () => {
    vi.useFakeTimers()
    const audio = createFakeAudio()
    setCelebrationAudio(audio.engine)
    show()
    const core = createTestCore({ prefs: { sound: true, reduceMotion: 'on' } })
    renderWithCore(<ResultsPage />, { core })
    const bar = screen.getByTestId('results-level-bar')
    expect(bar).not.toHaveAttribute('data-anim')
    const fill = within(bar).getByTestId('progress-fill')
    expect(fill).toHaveStyle({ width: `${(107 / 180) * 100}%` })
    act(() => void vi.advanceTimersByTime(4000))
    expect(audio.started).toBe(0)
  })
})
