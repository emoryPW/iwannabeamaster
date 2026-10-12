// HON-01..05: the Honest Page (PLAN 8.1).
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { RULES, type Rules } from '@shared/constants'
import {
  createTestCore,
  expectNoAxeViolations,
  renderWithCore,
  settle
} from '@renderer/data/testing'
import HonestPage, { HonestBody } from './index'
import { RANKS } from '@shared/ranks'
import { creditLines, inGameCounts } from './credit'

const withRules = (over: Partial<Rules>): Rules => ({ ...RULES, ...over })

describe('HON-01 marks once', () => {
  it('dispatches meta.mark seen:honest on the first visit only', async () => {
    const core = createTestCore()
    const spy = vi.spyOn(core.transport, 'invoke')
    const first = renderWithCore(<HonestPage />, { core })
    await settle()
    const marks = (): number =>
      spy.mock.calls.filter(
        ([ch, req]) =>
          ch === 'core:dispatch' && (req as { t?: string; key?: string }).t === 'meta.mark'
      ).length
    expect(marks()).toBe(1)
    expect(core.store.state().marks['seen:honest']).toBeDefined()
    first.unmount()
    renderWithCore(<HonestPage />, { core })
    await settle()
    expect(marks()).toBe(1)
  })
})

describe('HON-02 credit text follows RULES', () => {
  const manual = (rules: Rules): string => {
    renderWithCore(<HonestBody rules={rules} />)
    return screen.getByTestId('honest-credit-manual').textContent ?? ''
  }

  it('window, timer only and all-manual variants', () => {
    expect(manual(RULES)).toBe(
      'Manual entries count when they ended within the last 72 h and are 12 h or shorter.'
    )
  })
  it('timer only', () => {
    expect(manual(withRules({ credit: { manualWindowH: 0, manualMaxH: 12 } }))).toMatch(
      /progress only/
    )
  })
  it('all manual', () => {
    expect(manual(withRules({ credit: { manualWindowH: null, manualMaxH: 8 } }))).toBe(
      'Manual entries count whenever you add them, if they are 8 h or shorter.'
    )
  })
  it('daily cap, practice day and rest tokens', () => {
    renderWithCore(
      <HonestBody
        rules={withRules({ dayCapSec: 7200, restTokens: { enabled: false, every: 6, cap: 3 } })}
      />
    )
    expect(screen.getByTestId('honest-credit-cap')).toHaveTextContent(
      'capped at 2 h per practice day'
    )
    expect(screen.getByTestId('honest-credit-practice-day')).toHaveTextContent('15 minutes')
    expect(screen.getByTestId('honest-credit-rest')).toHaveTextContent('no Rest Tokens')
  })
  it('lines are generated from the rules', () => {
    expect(creditLines(RULES, '16 h').map((l) => l.id)).toEqual([
      'timer',
      'manual',
      'cap',
      'practice-day',
      'rest',
      'progress-only',
      'plan'
    ])
    expect(creditLines(RULES, '16 h')[4]?.params).toEqual({ every: 6, cap: 3 })
  })
})

describe('HON-03 content', () => {
  it('explains plan progress, the in-game-only mark, privacy and Steam hours', () => {
    renderWithCore(<HonestBody />)
    expect(screen.getByTestId('honest-credit-plan')).toHaveTextContent(
      'Plan progress counts timer and manual time. The plan achievement counts credited time only.'
    )
    const { total, count } = inGameCounts(RULES)
    expect(count).toBeGreaterThan(0)
    expect(screen.getByTestId('honest-in-game')).toHaveTextContent(
      `Steam allows ${RULES.steamAchievementCap} achievements`
    )
    expect(screen.getByTestId('honest-in-game')).toHaveTextContent(`${total}, so ${count}`)
    expect(screen.getByTestId('honest-myth')).toHaveTextContent('Ericsson')
    expect(screen.getByTestId('honest-privacy')).toBeInTheDocument()
    expect(screen.getByTestId('honest-steam-hours')).toBeInTheDocument()
  })

  it('zh-CN cites the books', () => {
    renderWithCore(<HonestBody />, { lang: 'zh-CN' })
    const myth = screen.getByTestId('honest-myth')
    expect(myth).toHaveTextContent('格拉德威尔')
    expect(myth).toHaveTextContent('《异类》')
    expect(myth).toHaveTextContent('艾利克森')
    expect(myth).toHaveTextContent('《刻意练习》')
  })
})

describe('HON-04 accessibility', () => {
  it('has no axe violations', async () => {
    const view = renderWithCore(<HonestBody />)
    await expectNoAxeViolations(view.container)
  })
})

describe('HON-05 level section and jump buttons', () => {
  it('states the rank marks and keeps the DOM order header, glance, sections', () => {
    renderWithCore(<HonestBody />)
    const level = screen.getByTestId('honest-level')
    expect(level).toHaveTextContent('How levels and ranks work')
    expect(level).toHaveTextContent('2L + 1')
    expect(level).toHaveTextContent(
      '10, 50, 100, 250, 500, 1,000, 2,500, 5,000, 7,500, 9,000, and 10,000'
    )
    expect(RANKS.slice(1)).toHaveLength(11)
    const page = screen.getByTestId('page-honest')
    const glance = screen.getByTestId('honest-glance')
    const myth = screen.getByTestId('honest-myth')
    expect(glance.compareDocumentPosition(myth) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(page.firstElementChild?.querySelector('h2')).toHaveTextContent('The honest page')
    expect(page.children[1]).toBe(glance)
  })

  it('six jump buttons scroll to and focus the section heading', () => {
    const scroll = vi.fn()
    Element.prototype.scrollIntoView = scroll
    renderWithCore(<HonestBody />)
    const ids = ['myth', 'credit', 'level', 'in-game', 'privacy', 'steam-hours']
    expect(screen.getByTestId('honest-nav').querySelectorAll('button')).toHaveLength(6)
    for (const id of ids) {
      fireEvent.click(screen.getByTestId(`honest-nav-${id}`))
      expect(document.activeElement).toBe(document.getElementById(`honest-${id}-h`))
    }
    expect(scroll).toHaveBeenCalledTimes(6)
  })

  it('zh-CN lists the marks with the Chinese list format', () => {
    renderWithCore(<HonestBody />, { lang: 'zh-CN' })
    expect(screen.getByTestId('honest-level')).toHaveTextContent('等级和段位怎么算')
  })
})

describe('ABT-03b art credit lists every vendored icon author', () => {
  it('about.artCredit names every author of AUTHORS.json in both languages', async () => {
    const authors: string[] = (
      await import('../../skins/pixel/assets/game-icons/AUTHORS.json', { with: { type: 'json' } })
    ).default
    const en = (await import('@shared/locales/en/about.json')).default.about.artCredit
    const zh = (await import('@shared/locales/zh-CN/about.json')).default.about.artCredit
    expect(authors.length).toBeGreaterThan(0)
    for (const slug of [...authors].sort()) {
      const name = slug
        .split('-')
        .map((w) => w[0].toUpperCase() + w.slice(1))
        .join(' ')
      expect(en).toContain(name)
      expect(zh).toContain(name)
    }
  })
})
