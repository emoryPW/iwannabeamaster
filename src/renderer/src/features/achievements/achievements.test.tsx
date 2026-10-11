// ACH-UI-01..06: the Achievements page (PLAN 7.4, 8.1).
import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { makeCtx } from '@shared/testing'
import type { Lang } from '@shared/types'
import { aiWorld, log, NOW } from '@core/views/testkit'
import { createI18n } from '@renderer/app/i18n'
import { expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import AchievementsPage, { AchievementsBody } from './index'
import { buildAchievementsModel } from './model'

const ctx = makeCtx({ now: NOW })

function view(state = aiWorld(), lang: Lang = 'en'): ReturnType<typeof render> {
  return render(
    <I18nextProvider i18n={createI18n(lang)}>
      <AchievementsBody model={buildAchievementsModel(state, ctx)} />
    </I18nextProvider>
  )
}

const cards = (id: string): HTMLElement[] =>
  within(screen.getByTestId(id)).getAllByTestId(/^achievement-/)

describe('ACH-UI-01 ladders', () => {
  it('show the earned rungs plus the next one and expand to every rung', async () => {
    view(aiWorld({ unlocks: ['HOURS_1', 'HOURS_10', 'STREAK_1', 'STREAK_2', 'STREAK_3'] }))
    expect(cards('ladder-HOURS')).toHaveLength(3)
    expect(cards('ladder-TOTAL_HOURS')).toHaveLength(1)
    expect(cards('ladder-STREAK')).toHaveLength(4)
    const user = userEvent.setup()
    for (const [family, n] of [
      ['HOURS', 12],
      ['TOTAL_HOURS', 12],
      ['STREAK', 65]
    ] as const) {
      const toggle = screen.getByTestId(`ladder-${family}-toggle`)
      expect(toggle).toHaveTextContent(`Show all ${n} rungs`)
      await user.click(toggle)
      expect(cards(`ladder-${family}`)).toHaveLength(n)
      expect(toggle).toHaveAttribute('aria-expanded', 'true')
    }
  })
})

describe('ACH-UI-02 steam state', () => {
  it('shows the in-game-only badge without a sync state, and waiting / sent / found otherwise', () => {
    const st = aiWorld({ unlocks: ['STREAK_1', 'STREAK_2', 'STREAK_3', 'STREAK_1500'] })
    st.unlocks.set('STREAK_2', { ...st.unlocks.get('STREAK_2')!, steamSyncedAt: NOW })
    st.unlocks.set('STREAK_3', {
      ...st.unlocks.get('STREAK_3')!,
      origin: 'steam',
      steamSyncedAt: NOW
    })
    view(st)
    const item = (k: string): HTMLElement => screen.getByTestId(`achievement-${k}`)
    expect(within(item('STREAK_1')).getByTestId('sync-waiting')).toHaveTextContent(
      'Waiting for Steam'
    )
    expect(within(item('STREAK_2')).getByTestId('sync-sent')).toHaveTextContent('Sent to Steam')
    expect(within(item('STREAK_3')).getByTestId('sync-found')).toHaveTextContent('Found on Steam')
    const g = item('STREAK_1500')
    expect(within(g).getByTestId('in-game-only')).toHaveTextContent('In-game only')
    expect(g).toHaveTextContent(
      'Steam allows 100 achievements for a new game. This one is kept here and goes to Steam when the limit is lifted.'
    )
    expect(within(g).queryByTestId(/^sync-/)).toBeNull()
  })
})

describe('ACH-UI-03 hidden entries', () => {
  it('shows ??? until earned', () => {
    const { unmount } = view()
    const hidden = screen.getByTestId('achievement-SECRET_FINE_PRINT')
    expect(within(hidden).getByRole('heading')).toHaveTextContent('???')
    unmount()
    view(aiWorld({ unlocks: ['SECRET_FINE_PRINT'] }))
    expect(screen.getByTestId('achievement-SECRET_FINE_PRINT')).toHaveTextContent(
      'Read the Fine Print'
    )
  })
})

describe('ACH-UI-04 progress and history', () => {
  it('reads progress from the high-water marks', async () => {
    const st = aiWorld({ sessions: [log('s1', 'linalg', 30)] })
    st.highWater.STAT_PEAK_MASTERY_MIN = 120 * 60
    st.highWater.STAT_BEST_STREAK_DAYS = 41
    view(st)
    const user = userEvent.setup()
    await user.click(screen.getByTestId('ladder-HOURS-toggle'))
    await user.click(screen.getByTestId('ladder-STREAK-toggle'))
    expect(screen.getByTestId('achievement-HOURS_1000')).toHaveTextContent(
      '120 of 1,000 credited hours'
    )
    expect(screen.getByTestId('achievement-STREAK_50')).toHaveTextContent(
      'best chain 41 of 50 days'
    )
  })

  it('marks an earned entry whose metric later fell as history edited', () => {
    view(aiWorld({ unlocks: ['HOURS_1'] }))
    expect(
      within(screen.getByTestId('achievement-HOURS_1')).getByTestId('edited')
    ).toHaveTextContent('history edited')
    const ok = aiWorld({ unlocks: ['DAILY_HOUR'], sessions: [log('s1', 'linalg', 90)] })
    expect(
      buildAchievementsModel(ok, ctx)
        .singles.at(-1)
        ?.entries.find((e) => e.key === 'DAILY_HOUR')?.edited
    ).toBe(false)
  })

  it('does not flag a Steam-origin unlock whose local metric was never reached', () => {
    const st = aiWorld({ unlocks: ['HOURS_1'] })
    st.unlocks.set('HOURS_1', { ...st.unlocks.get('HOURS_1')!, origin: 'steam' })
    const m = buildAchievementsModel(st, ctx)
    const e = m.ladders.find((l) => l.family === 'HOURS')?.all.find((x) => x.key === 'HOURS_1')
    expect(e?.sync).toBe('found')
    expect(e?.edited).toBe(false)
  })
})

describe('ACH-UI-05 page', () => {
  it('renders from the demo world, links to the honest page and has no axe violations', async () => {
    const { container } = renderWithCore(<AchievementsPage />, { demo: true })
    expect(screen.getByTestId('page-achievements')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /honest page/ })).toHaveAttribute('href', '#/honest')
    expect(screen.getByText('Discovery')).toBeInTheDocument()
    await expectNoAxeViolations(container)
  })

  it('has no axe violations when every rung is open', async () => {
    const { container } = view()
    const user = userEvent.setup()
    for (const f of ['HOURS', 'TOTAL_HOURS', 'STREAK'])
      await user.click(screen.getByTestId(`ladder-${f}-toggle`))
    await expectNoAxeViolations(container)
    // About 0.9 s alone; axe over every open rung exceeds the 5 s default under a full parallel run.
  }, 15_000)
})

describe('ACH-UI-06 zh-CN', () => {
  it('renders Chinese text with no raw keys', () => {
    const { container } = view(aiWorld({ unlocks: ['STREAK_1500'] }), 'zh-CN')
    expect(screen.getByText('连续练习')).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/achievements\./)
    expect(screen.getByTestId('achievement-STREAK_1500')).toHaveTextContent('仅限游戏内')
  })
})
