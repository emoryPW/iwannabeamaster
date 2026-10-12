// ACH-UI-01..06: the Achievements page (PLAN 7.4, 8.1).
import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { makeCtx } from '@shared/testing'
import type { Lang } from '@shared/types'
import { aiWorld, log, NOW } from '@core/views/testkit'
import { SkinProvider } from '@renderer/skins'
import { createI18n } from '@renderer/app/i18n'
import { expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import AchievementsPage, { AchievementsBody } from './index'
import { buildAchievementsModel } from './model'

const ctx = makeCtx({ now: NOW })

function view(state = aiWorld(), lang: Lang = 'en'): ReturnType<typeof render> {
  return render(
    <I18nextProvider i18n={createI18n(lang)}>
      <SkinProvider skin="pixel">
        <AchievementsBody model={buildAchievementsModel(state, ctx)} />
      </SkinProvider>
    </I18nextProvider>
  )
}

/** Turns pages (first back, then forward) until the slot is on screen, then selects it. */
async function pick(user: ReturnType<typeof userEvent.setup>, key: string): Promise<void> {
  for (const dir of ['prev', 'next'] as const) {
    for (let p = 0; p < 6 && !screen.queryByTestId(`achievement-${key}`); p++) {
      const btn = screen.getByTestId(`inv-pager-${dir}`)
      if (!(btn as HTMLButtonElement).disabled) await user.click(btn)
    }
  }
  await user.click(screen.getByTestId(`achievement-${key}`))
}

const slots = (): HTMLElement[] => screen.queryAllByTestId(/^achievement-/)
const pageText = (): string => screen.getByTestId('inv-pager').textContent ?? ''

describe('ACH-UI-01 sets and pages', () => {
  it('renders ceil(size / 12) pages per set', async () => {
    view()
    const user = userEvent.setup()
    expect(slots()).toHaveLength(12)
    for (const [tab, size] of [
      ['hours', 12],
      ['water', 12],
      ['flame', 65],
      ['days', 22]
    ] as const) {
      await user.click(screen.getByTestId(`inv-tab-${tab}`))
      const pages = Math.ceil(size / 12)
      expect(slots()).toHaveLength(Math.min(12, size))
      expect(pageText()).toContain(`Page 1 of ${pages}`)
      for (let p = 2; p <= pages; p++) {
        await user.click(screen.getByTestId('inv-pager-next'))
        expect(pageText()).toContain(`Page ${p} of ${pages}`)
      }
    }
  })
})

describe('ACH-UI-02 steam state', () => {
  it('shows the in-game-only badge without a sync state, and waiting / sent / found otherwise', async () => {
    const st = aiWorld({ unlocks: ['STREAK_1', 'STREAK_2', 'STREAK_3', 'STREAK_1500'] })
    st.unlocks.set('STREAK_2', { ...st.unlocks.get('STREAK_2')!, steamSyncedAt: NOW })
    st.unlocks.set('STREAK_3', {
      ...st.unlocks.get('STREAK_3')!,
      origin: 'steam',
      steamSyncedAt: NOW
    })
    view(st)
    const user = userEvent.setup()
    await user.click(screen.getByTestId('inv-tab-flame'))
    const detail = async (k: string): Promise<HTMLElement> => {
      await pick(user, k)
      return screen.getByTestId('inv-detail')
    }
    expect(within(await detail('STREAK_1')).getByTestId('sync-waiting')).toHaveTextContent(
      'Waiting for Steam'
    )
    expect(within(await detail('STREAK_2')).getByTestId('sync-sent')).toHaveTextContent(
      'Sent to Steam'
    )
    expect(within(await detail('STREAK_3')).getByTestId('sync-found')).toHaveTextContent(
      'Found on Steam'
    )
    const g = await detail('STREAK_1500')
    expect(within(g).getByTestId('in-game-only')).toHaveTextContent('In-game only')
    expect(g).toHaveTextContent(
      'Steam allows 100 achievements for a new game. This one is kept here and goes to Steam when the limit is lifted.'
    )
    expect(within(g).queryByTestId(/^sync-/)).toBeNull()
  })
})

describe('ACH-UI-03 hidden entries', () => {
  it('shows ??? until earned', async () => {
    const { unmount } = view()
    const u = userEvent.setup()
    await u.click(screen.getByTestId('inv-tab-days'))
    await pick(u, 'SECRET_FINE_PRINT')
    const hidden = screen.getByTestId('achievement-SECRET_FINE_PRINT')
    expect(within(hidden).getByRole('heading')).toHaveTextContent('???')
    unmount()
    view(aiWorld({ unlocks: ['SECRET_FINE_PRINT'] }))
    await userEvent.setup().click(screen.getByTestId('inv-tab-days'))
    await pick(userEvent.setup(), 'SECRET_FINE_PRINT')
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
    await pick(user, 'HOURS_1000')
    expect(screen.getByTestId('inv-detail')).toHaveTextContent('120 of 1,000 credited hours')
    await user.click(screen.getByTestId('inv-tab-flame'))
    await pick(user, 'STREAK_50')
    expect(screen.getByTestId('inv-detail')).toHaveTextContent('41 / 50')
  })

  it('marks an earned entry whose metric later fell as history edited', async () => {
    view(aiWorld({ unlocks: ['HOURS_1'] }))
    await pick(userEvent.setup(), 'HOURS_1')
    expect(within(screen.getByTestId('inv-detail')).getByTestId('edited')).toHaveTextContent(
      'history edited'
    )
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
    const { container } = renderWithCore(
      <SkinProvider skin="pixel">
        <AchievementsPage />
      </SkinProvider>,
      { demo: true }
    )
    expect(screen.getByTestId('page-achievements')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /honest page/ })).toHaveAttribute('href', '#/honest')
    await userEvent.setup().click(screen.getByTestId('inv-tab-days'))
    expect(screen.getByText('Discovery')).toBeInTheDocument()
    await expectNoAxeViolations(container)
  })

  it('shows earned dates in the slots and leaves the badges slot empty', () => {
    view(aiWorld({ unlocks: ['HOURS_1'] }))
    expect(
      within(screen.getByTestId('achievement-HOURS_1')).getByTestId('earned-date')
    ).toBeInTheDocument()
    expect(document.querySelector('[data-slot="achievements-badges"]')).toBeEmptyDOMElement()
  })

  it('has no axe violations in list mode', async () => {
    const { container } = view()
    await userEvent.setup().click(screen.getByTestId('inv-view-list'))
    expect(screen.getByTestId('inv-table')).toBeInTheDocument()
    await expectNoAxeViolations(container)
  }, 15_000)
})

describe('ACH-UI-06 zh-CN', () => {
  it('renders Chinese text with no raw keys', async () => {
    const { container } = view(aiWorld({ unlocks: ['STREAK_1500'] }), 'zh-CN')
    const user = userEvent.setup()
    await user.click(screen.getByTestId('inv-tab-flame'))
    expect(screen.getByText('连续练习')).toBeInTheDocument()
    await pick(user, 'STREAK_1500')
    expect(container.textContent).not.toMatch(/achievements\./)
    expect(screen.getByTestId('inv-detail')).toHaveTextContent('仅限游戏内')
  })
})

describe('ACH-UI-07 skins', () => {
  it('renders with the fallback wall (no provider) and with the pixel skin', () => {
    const model = buildAchievementsModel(aiWorld(), ctx)
    const first = render(
      <I18nextProvider i18n={createI18n('en')}>
        <AchievementsBody model={model} />
      </I18nextProvider>
    )
    expect(screen.getByTestId('inv-tabs')).toBeInTheDocument()
    first.unmount()
    render(
      <I18nextProvider i18n={createI18n('en')}>
        <SkinProvider skin="pixel">
          <AchievementsBody model={model} />
        </SkinProvider>
      </I18nextProvider>
    )
    expect(screen.getByTestId('inv-tabs')).toBeInTheDocument()
    expect(slots()).toHaveLength(12)
  })
})
