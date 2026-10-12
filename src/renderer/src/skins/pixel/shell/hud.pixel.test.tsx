// HUD-01 to HUD-07, SKN-07c: the HUD windows and menu rail of the pixel skin.
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { I18nextProvider } from 'react-i18next'
import { describe, expect, it, vi } from 'vitest'
import { createI18n } from '@renderer/app/i18n'
import { expectNoAxeViolations } from '@renderer/data/testing'
import { levelProgress, practiceRings } from '@core/progress/levels'
import type { HeroView, HudView } from '@shared/questViews'
import type { Lang } from '@shared/types'
import { FrameLayoutContext } from '../../FrameLayout'
import { SkinProvider } from '../../SkinProvider'
import { practiceTexts, useHudFmt } from './hud'
import { HudRow } from './HudRow'
import { Menu } from './Menu'
import { TodayWindow } from './TodayWindow'
import { MasterySlots } from './MasterySlots'

const H = 3600

function hero(sec: number): HeroView {
  const level = levelProgress(sec)
  return {
    masteryId: 'ai',
    title: 'AI',
    color: null,
    archived: false,
    rankIndex: 3,
    rankName: { en: 'Practitioner', 'zh-CN': '实践者' },
    nextRankName: { en: 'Journeyman', 'zh-CN': '熟练者' },
    rankFraction: 0.09,
    rankIntoSec: 23 * H,
    rankSpanSec: 250 * H,
    remainingToRankSec: 227 * H,
    level,
    outfit: { tier: 1, nextTier: 2, nextAtHours: 1000 },
    position: 4.09,
    rolledSec: sec,
    creditedSec: sec,
    masteryPct: 0.027
  }
}

const other = (id: string, title: string, lv: number, sec: number, archived: boolean) => ({
  id,
  title,
  color: null,
  level: lv,
  rolledSec: sec,
  rankName: { en: archived ? 'Explorer' : 'Apprentice', 'zh-CN': archived ? '探索者' : '学徒' },
  nextRankName: archived ? null : { en: 'Practitioner', 'zh-CN': '实践者' },
  archived,
  toNextRankSec: archived ? null : 43.25 * H
})

function hud(partial: Partial<HudView> = {}): HudView {
  const sec = 273 * H
  const p = levelProgress(492.28 * H)
  return {
    hero: { ...hero(sec), level: levelProgress(273.0 * H - 0) },
    practice: { level: p, allSec: Math.round(492.2833 * H), rings: practiceRings(p.level) },
    others: [
      other('gt', 'Guitar', 14, 206.75 * H, false),
      other('jp', 'Japanese', 3, 12.5 * H, true)
    ],
    today: { sec: 2700, targetSec: 1800, met: true, bonusSec: 900 },
    goals: { nextLevelSec: null, nextRankSec: null, nextItem: null },
    streak: { days: 7, best: 24 },
    tokens: null,
    ...partial
  }
}

const wrap = (node: React.ReactNode, lang: Lang = 'en'): React.JSX.Element => (
  <I18nextProvider i18n={createI18n(lang)}>
    <SkinProvider skin="pixel">{node}</SkinProvider>
  </I18nextProvider>
)

/** A hero 17.033 h into Lv 16 (256 h + 17.033 h). */
const demoHud = (): HudView => {
  const h = hero(982920)
  return hud({ hero: h })
}

describe('HUD-01 demo goldens', () => {
  it('prints the hero, practice, slot and Today lines', () => {
    render(wrap(<HudRow hud={demoHud()} />))
    expect(screen.getByText('Lv 16')).toBeTruthy()
    expect(screen.getByTestId('hud-hero')).toHaveTextContent(
      '17/33 h to Lv 17: 16 h (1,022 / 1,980 XP)'
    )
    expect(screen.getByTestId('hud-practice')).toHaveTextContent('Practice Lv 22')
    expect(screen.getByTestId('hud-practice')).toHaveTextContent('492 h 17 min')
    const slot = screen.getByTestId('hud-mastery-gt')
    expect(slot).toHaveTextContent('Lv 14')
    expect(slot).toHaveTextContent('206.7 h Apprentice')
    expect(slot).toHaveTextContent('43.3 h to Practitioner')
    expect(screen.getByTestId('hud-mastery-jp')).toHaveTextContent('Archived')
    expect(screen.getByTestId('hud-mastery-jp')).toHaveTextContent('12.5 h Explorer')
  })
  it('Today shows the amount, the status and the bonus', () => {
    render(wrap(<TodayWindow today={hud().today} day="2026-10-05" />))
    const w = screen.getByTestId('hud-today')
    expect(w).toHaveTextContent('45 of 30 min')
    expect(w).toHaveTextContent('Daily target met')
    expect(w).toHaveTextContent('+15 min extra')
    expect(w).toHaveTextContent('Mon, Oct 5')
    expect(within(w).getByRole('progressbar', { name: '45 min of 30 min today' })).toBeTruthy()
  })
  it('zh renders the same data', () => {
    render(wrap(<HudRow hud={demoHud()} />, 'zh-CN'))
    expect(screen.getByTestId('hud-practice')).toHaveTextContent('练习等级 22')
    expect(screen.getByTestId('hud-hero')).toHaveTextContent('实践者')
  })
})

describe('HUD-02 aria labels', () => {
  it('every window is a labelled group; the portrait link names the level and rank', async () => {
    const { container } = render(wrap(<HudRow hud={demoHud()} />))
    expect(
      screen.getByRole('group', { name: /^AI, Level 16, Practitioner\. 17\/33 h/ })
    ).toBeTruthy()
    expect(
      screen.getByRole('group', { name: /^Practice Lv 22, 492 h 17 min all time\. / })
    ).toBeTruthy()
    expect(screen.getByTestId('hud-portrait').getAttribute('aria-label')).toBe(
      'Open AI: Level 16, Practitioner'
    )
    expect(screen.getByTestId('hud-portrait').getAttribute('href')).toBe('#/mastery/ai')
    expect(screen.getByTestId('hud-xp')).toBeTruthy()
    await expectNoAxeViolations(container)
  })
  it('Today group label spells the content once', () => {
    render(wrap(<TodayWindow today={hud().today} day="2026-10-05" />))
    expect(
      screen.getByRole('group', {
        name: 'Today, Mon, Oct 5. 45 of 30 min. Daily target met. +15 min extra'
      })
    ).toBeTruthy()
  })
})

describe('HUD-03 More masteries popover', () => {
  const four = hud({
    others: [
      other('a', 'A', 5, 30 * H, false),
      other('b', 'B', 4, 20 * H, false),
      other('c', 'C', 3, 10 * H, false),
      other('d', 'D', 2, 5 * H, true)
    ]
  })
  it('opens, lists the rest, closes on Escape and returns focus', async () => {
    const user = userEvent.setup()
    render(wrap(<MasterySlots others={four.others} tier="full" />))
    expect(screen.getByTestId('hud-mastery-a')).toBeTruthy()
    expect(screen.queryByTestId('hud-mastery-b')).toBeNull()
    const btn = screen.getByTestId('hud-more')
    expect(btn.getAttribute('aria-expanded')).toBe('false')
    expect(btn).toHaveTextContent('+3')
    await user.click(btn)
    expect(btn.getAttribute('aria-expanded')).toBe('true')
    const panel = screen.getByTestId('hud-more-panel')
    expect(btn.getAttribute('aria-controls')).toBe(panel.id)
    expect(within(panel).getAllByRole('link')).toHaveLength(3)
    await user.keyboard('{Escape}')
    expect(screen.queryByTestId('hud-more-panel')).toBeNull()
    expect(document.activeElement).toBe(btn)
  })
  it('an outside click closes it', async () => {
    const user = userEvent.setup()
    render(wrap(<MasterySlots others={four.others} tier="medium" />))
    await user.click(screen.getByTestId('hud-more'))
    expect(screen.getByTestId('hud-more')).toHaveTextContent('+4')
    await user.click(document.body)
    expect(screen.queryByTestId('hud-more-panel')).toBeNull()
  })
})

describe('HUD-04 empty profile', () => {
  it('shows No mastery yet and no portrait link', () => {
    const empty = hud({ hero: null, others: [] })
    render(wrap(<HudRow hud={empty} />))
    expect(screen.getByTestId('hud-hero')).toHaveTextContent('No mastery yet')
    expect(screen.getByTestId('hud-portrait').tagName).toBe('SPAN')
    expect(screen.queryByTestId('hud-more')).toBeNull()
  })
})

describe('HUD-05 pips', () => {
  it('Lv 16 at 36 pips shows 33 pips and no caption', () => {
    const { container } = render(wrap(<HudRow hud={demoHud()} />))
    const bar = container.querySelector('[data-testid="hud-xp"] [role="progressbar"]')
    expect((bar as HTMLElement).style.getPropertyValue('--pips')).toBe('33')
    expect(screen.getByTestId('hud-hero').textContent).not.toMatch(/1 pip/)
  })
  it('Lv 20 shows the 1 pip = 2 h caption', () => {
    const h = hero(400 * H)
    expect(h.level.level).toBe(20)
    render(wrap(<HudRow hud={hud({ hero: h })} />))
    expect(screen.getByTestId('hud-hero')).toHaveTextContent('1 pip = 2 h')
    expect(screen.getByRole('group', { name: /1 pip = 2 h/ })).toBeTruthy()
  })
})

describe('HUD-06 review fixes', () => {
  const notMet = (sec: number) => ({ sec, targetSec: 1800, met: false, bonusSec: 0 })
  it('Today not met rounds the remainder up and done down', () => {
    const { unmount } = render(wrap(<TodayWindow today={notMet(900)} day="2026-10-05" />))
    expect(screen.getByTestId('hud-today')).toHaveTextContent('15 of 30 min')
    expect(screen.getByTestId('hud-today')).toHaveTextContent('15 min to go')
    unmount()
    render(wrap(<TodayWindow today={notMet(1790)} day="2026-10-05" />))
    expect(screen.getByTestId('hud-today')).toHaveTextContent('29 of 30 min')
    expect(screen.getByTestId('hud-today')).toHaveTextContent('1 min to go')
  })
  it('zh Today and group names use zh punctuation', () => {
    const { unmount } = render(wrap(<TodayWindow today={hud().today} day="2026-10-05" />, 'zh-CN'))
    expect(screen.getByTestId('hud-today')).toHaveTextContent('45 / 30 分钟')
    expect(screen.getByTestId('hud-today')).toHaveTextContent('今日目标达成')
    unmount()
    render(wrap(<HudRow hud={demoHud()} />, 'zh-CN'))
    expect(screen.getByTestId('hud-portrait').getAttribute('aria-label')).toContain('等级 16')
    expect(screen.getByTestId('hud-practice').getAttribute('aria-label')).toMatch(
      /^练习等级 22，.* 累计。/
    )
    expect(screen.getByTestId('hud-mastery-gt').getAttribute('aria-label')).toMatch(
      /^Guitar，等级 14，.*。/
    )
  })
  it('top rank shows Top rank reached', () => {
    const top = {
      ...other('t', 'Top', 30, 900 * H, false),
      nextRankName: null,
      toNextRankSec: null
    }
    render(wrap(<MasterySlots others={[top]} tier="full" />))
    expect(screen.getByTestId('hud-mastery-t')).toHaveTextContent('Top rank reached')
  })
  it('slot group name is short; the link carries the figures', () => {
    render(wrap(<MasterySlots others={[other('a', 'A', 5, 30 * H, false)]} tier="full" />))
    expect(screen.getByTestId('hud-slot-a').getAttribute('aria-label')).toBe('A')
  })
  it('medium tier: 34 pips, caption at Lv 17, chip lists every other', async () => {
    const h = hero(289 * H)
    expect(h.level.level).toBe(17)
    const four = ['a', 'b', 'c'].map((id) => other(id, id.toUpperCase(), 3, 5 * H, false))
    render(wrap(<HudRow hud={hud({ hero: h, others: four })} tier="medium" compact />))
    expect(screen.getByTestId('hud-hero')).toHaveTextContent('1 pip = 2 h')
    expect(screen.getByTestId('hud-more')).toHaveTextContent('+3')
    await userEvent.setup().click(screen.getByTestId('hud-more'))
    expect(within(screen.getByTestId('hud-more-panel')).getAllByRole('link')).toHaveLength(3)
  })
})

describe('HUD-07 R5x2 Today rows, Tight HUD pips, and Menu rail status & tooltip', () => {
  it('TodayWindow renders all four rows and both target-met and bonus chips without l8 clipping', () => {
    render(wrap(<TodayWindow today={hud().today} day="2026-10-05" />))
    const header = screen.getByTestId('hud-today-header')
    const amount = screen.getByTestId('hud-today-amount')
    const status = screen.getByTestId('hud-today-status')
    expect(header).toHaveTextContent('Today')
    expect(header).toHaveTextContent('Mon, Oct 5')
    expect(amount).toHaveTextContent('45 of 30 min')
    expect(screen.getByRole('progressbar', { name: '45 min of 30 min today' })).toBeTruthy()
    expect(status.classList.contains('pq-hud-l8')).toBe(false)
    expect(status.querySelectorAll('[data-ui="chip"]')).toHaveLength(1)
    expect(status).toHaveTextContent('Daily target met')
    expect(status.hasAttribute('data-met')).toBe(true)
    const bonus = screen.getByTestId('hud-today-bonus')
    expect(bonus).toHaveTextContent('+15 min extra')
    expect(bonus.querySelector('.pq-figs')?.textContent).toBe('+15 min extra')
  })

  it('Today unmet shows remaining time as one figures node and no bonus row; extra-less met has none', () => {
    const t = { sec: 900, targetSec: 1800, met: false, bonusSec: 0 }
    const { unmount } = render(wrap(<TodayWindow today={t} day="2026-10-05" />))
    const status = screen.getByTestId('hud-today-status')
    expect(status.hasAttribute('data-met')).toBe(false)
    expect(status.querySelector('.pq-figs')?.textContent).toBe('15 min to go')
    expect(status.querySelector('[data-ui="chip"]')).toBeNull()
    expect(screen.queryByTestId('hud-today-bonus')).toBeNull()
    unmount()
    render(wrap(<TodayWindow today={{ ...t, sec: 1800, met: true }} day="2026-10-05" />))
    expect(screen.getByTestId('hud-today-status')).toHaveTextContent('Daily target met')
    expect(screen.queryByTestId('hud-today-bonus')).toBeNull()
  })

  it('Today zh keeps the met, left and bonus text whole', () => {
    render(wrap(<TodayWindow today={hud().today} day="2026-10-05" />, 'zh-CN'))
    expect(screen.getByTestId('hud-today-status')).toHaveTextContent('今日目标达成')
    expect(screen.getByTestId('hud-today-bonus').querySelector('.pq-figs')?.textContent).toMatch(
      /15/
    )
  })

  it('HudRow at Tight scales Lv 16 pips to 17 with 1 pip = 2 h caption and sets data-tight', () => {
    const { container } = render(
      wrap(
        <FrameLayoutContext.Provider
          value={{
            tier: 'tight',
            short: false,
            goals: null,
            railStatusTarget: null,
            setRailStatusTarget: () => undefined
          }}
        >
          <HudRow hud={demoHud()} tier="medium" compact />
        </FrameLayoutContext.Provider>
      )
    )
    const heroWin = screen.getByTestId('hud-hero')
    const lines = heroWin.querySelector('.pq-hud-lines')
    expect(lines?.hasAttribute('data-tight')).toBe(true)
    expect(lines?.hasAttribute('data-compact')).toBe(true)
    const bar = container.querySelector('[data-testid="hud-xp"] [role="progressbar"]')
    expect((bar as HTMLElement).style.getPropertyValue('--pips')).toBe('17')
    expect(heroWin).toHaveTextContent('Lv 16')
    expect(heroWin).toHaveTextContent('1 pip = 2 h')
  })

  it('Menu registers railStatusTarget and provides standalone portaled tooltip at Compact', () => {
    const setRailStatusTarget = vi.fn()
    const { unmount } = render(
      wrap(
        <FrameLayoutContext.Provider
          value={{
            tier: 'compact',
            short: false,
            goals: null,
            railStatusTarget: null,
            setRailStatusTarget
          }}
        >
          <Menu
            nav={
              <nav aria-label="Main navigation">
                <a href="#/home" data-testid="nav-home" data-label="Today">
                  <span>Today</span>
                </a>
              </nav>
            }
          />
        </FrameLayoutContext.Provider>
      )
    )
    const railSlot = screen.getByTestId('menu-rail-status')
    expect(setRailStatusTarget).toHaveBeenCalledWith(railSlot)

    const link = screen.getByTestId('nav-home')
    fireEvent.mouseOver(link)
    const tip = screen.getByTestId('nav-tooltip')
    expect(tip).toHaveAttribute('role', 'tooltip')
    expect(tip).toHaveTextContent('Today')
    expect(tip.parentElement).toBe(document.body)

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByTestId('nav-tooltip')).toBeNull()

    fireEvent.focus(link)
    expect(screen.getByTestId('nav-tooltip')).toHaveTextContent('Today')
    fireEvent.blur(link)
    expect(screen.queryByTestId('nav-tooltip')).toBeNull()

    unmount()
    expect(setRailStatusTarget.mock.lastCall?.[0]).toBeNull()
  })
})

describe('HUD Practice readable pair', () => {
  it.each([
    ['en', '492 h 17 min', '492.2 h'],
    ['zh-CN', '492 小时 17 分钟', '492.2 小时']
  ] as const)('renders exact and compact figures (%s)', (lang, exact, compact) => {
    render(wrap(<HudRow hud={demoHud()} />, lang))
    const w = screen.getByTestId('hud-practice')
    const ex = w.querySelector('.pq-hud-exact')
    const co = w.querySelector('.pq-hud-compact')
    expect(ex).toHaveTextContent(exact)
    expect(co).toHaveTextContent(compact)
    // Assistive tech reads the exact duration once: the compact span is hidden, the label keeps it
    expect(co?.getAttribute('aria-hidden')).toBe('true')
    expect(ex?.getAttribute('aria-hidden')).toBeNull()
    expect(w.getAttribute('aria-label')).toContain(exact)
    expect(w.getAttribute('aria-label')).not.toContain(compact)
  })
  it('switches to the compact figure when the exact duration is wider than its line (R8a 1)', () => {
    const w = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200)
    const c = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100)
    try {
      render(wrap(<HudRow hud={demoHud()} />, 'zh-CN'))
      const line = screen.getByTestId('hud-practice').querySelector('.pq-hud-time')
      expect(line?.getAttribute('data-fit')).toBe('compact')
    } finally {
      w.mockRestore()
      c.mockRestore()
    }
  })
  it('keeps the exact figure when it fits', () => {
    render(wrap(<HudRow hud={demoHud()} />, 'en'))
    const line = screen.getByTestId('hud-practice').querySelector('.pq-hud-time')
    expect(line?.getAttribute('data-fit')).toBe('exact')
  })
  it('practiceTexts returns the compact text', () => {
    const Probe = (): React.JSX.Element => {
      const f = useHudFmt()
      return <p data-testid="probe">{practiceTexts(hud().practice, f).compact}</p>
    }
    render(wrap(<Probe />))
    expect(screen.getByTestId('probe').textContent).toBe('492.2 h')
  })
})
