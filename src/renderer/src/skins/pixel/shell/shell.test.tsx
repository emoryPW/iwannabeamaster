import type { HudView } from '@shared/questViews'
// SHELL-01 to SHELL-03 (+ GoalChips, frame insets, stars): the pixel ShellFrame in jsdom, inside a
// SkinProvider as the App provides it.
import { act, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createRouter } from '@renderer/app/router'
import { Shell } from '@renderer/app/Shell'
import { createTestCore, expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import type { Lang } from '@shared/types'
import { SkinProvider } from '../../SkinProvider'
import { frameInsets } from './useFrameVars'
import { starField } from './Stage'
import { goalChips } from './GoalChips'
import type { HudFmt } from './hud'

const stub = {
  home: () => <p>stub home</p>,
  plan: () => <p>stub plan</p>,
  'mastery/:id': () => <p>stub mastery</p>
}

function mount(lang: Lang = 'en'): ReturnType<typeof renderWithCore> {
  return renderWithCore(
    <SkinProvider skin="pixel">
      <Shell router={createRouter({ routes: stub })} />
    </SkinProvider>,
    { core: createTestCore({ demo: true, lang }), lang }
  )
}

describe('SHELL pixel frame', () => {
  beforeEach(() => {
    window.location.hash = '#/home'
  })
  afterEach(() => {
    window.location.hash = ''
    delete document.documentElement.dataset.tier
    delete document.documentElement.dataset.short
  })

  it.each<Lang>(['en', 'zh-CN'])('SHELL-01 landmarks and ids (%s)', async (lang) => {
    mount(lang)
    await screen.findByText('stub home')
    expect(document.querySelectorAll('h1')).toHaveLength(1)
    // R8b 1: the sr-only h1 and the side column sit inside landmarks (axe `region`).
    expect(screen.getByTestId('app-header')).toContainElement(document.querySelector('h1'))
    expect(document.querySelector('.pq-side')?.tagName).toBe('ASIDE')
    expect(document.querySelector('.pq-side')).toHaveAccessibleName()
    const nav = screen.getByRole('navigation')
    expect(within(nav).getAllByRole('link')).toHaveLength(8)
    const header = screen.getByTestId('app-header')
    for (const id of ['timer-bar', 'celebration-host', 'header-slots', 'hud', 'bar-goals']) {
      expect(within(header).getByTestId(id)).toBeInTheDocument()
    }
    expect(document.querySelectorAll('main')).toHaveLength(1)
    expect(document.querySelector('main')).toHaveAttribute('tabindex', '-1')
    expect(screen.getByTestId('dialog-hosts')).toBeInTheDocument()
    expect(screen.getByTestId('menu-window')).toContainElement(nav)
    expect(screen.getByTestId('hud-today')).toBeInTheDocument()
    expect(screen.getByTestId('hud-hero')).toBeInTheDocument()
    expect(screen.getByTestId('skip-main')).toBeInTheDocument()
  })

  it('SHELL-01b skip button focuses main; order is skip, menu, header, main', async () => {
    mount()
    await screen.findByText('stub home')
    const skip = screen.getByTestId('skip-main')
    skip.click()
    expect(document.activeElement).toBe(document.querySelector('main'))
    const order = [
      skip,
      screen.getByTestId('menu-window'),
      screen.getByTestId('app-header'),
      document.querySelector('main') as HTMLElement
    ]
    for (let i = 1; i < order.length; i++) {
      expect(
        order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    }
  })

  it('SHELL-02 each tier writes its layout class and drops what does not fit', async () => {
    mount()
    await screen.findByText('stub home')
    const shell = screen.getByTestId('pq-shell')
    expect(shell).toHaveAttribute('data-layout', 'full')
    for (const tier of ['medium', 'compact', 'tight'] as const) {
      await act(async () => {
        document.documentElement.dataset.tier = tier
        await Promise.resolve()
      })
      await waitFor(() => expect(shell).toHaveAttribute('data-layout', tier))
      expect(shell).toHaveClass(`pq-shell--${tier}`)
      expect(screen.queryByTestId('hud-today')).toBeNull()
    }
    await act(async () => {
      document.documentElement.dataset.tier = 'full'
      document.documentElement.dataset.short = ''
      await Promise.resolve()
    })
    await waitFor(() => expect(shell).toHaveAttribute('data-short'))
    expect(screen.queryByTestId('hud-today')).toBeNull()
  })

  it('SHELL-03 publishes --frame-* per tier and the overlays read them', async () => {
    mount()
    await screen.findByText('stub home')
    const style = document.documentElement.style
    expect(style.getPropertyValue('--frame-top')).toBe('calc(52 * var(--px))')
    expect(style.getPropertyValue('--frame-left')).toBe('calc(112 * var(--px))')
    expect(style.getPropertyValue('--bar-h')).toBe('calc(52 * var(--px))')
    await act(async () => {
      document.documentElement.dataset.tier = 'compact'
      await Promise.resolve()
    })
    await waitFor(() => expect(style.getPropertyValue('--frame-left')).toBe('calc(40 * var(--px))'))
    expect(frameInsets('tight', false)).toMatchObject({ left: 0, top: 56, bottom: 36 })
    expect(frameInsets('full', true)).toMatchObject({ top: 44, bottom: 40 })
    expect(frameInsets('tight', true)).toMatchObject({ left: 0, top: 56, bottom: 36 })
  })

  it('removes the frame variables when the shell unmounts', async () => {
    const r = mount()
    await screen.findByText('stub home')
    r.unmount()
    expect(document.documentElement.style.getPropertyValue('--frame-top')).toBe('')
  })

  it('GoalChips print ceil hours and the Top rank / dash states (en and zh-CN units)', async () => {
    mount()
    await screen.findByText('stub home')
    expect(within(screen.getByTestId('goal-level')).getByText(/h$/)).toBeInTheDocument()
    expect(screen.getByTestId('goal-rank').textContent).toMatch(/Next rank/)
    const f = {
      lang: 'en',
      units: { h: 'h', min: 'min' },
      sep: { comma: ', ', stop: '. ', colon: ': ' },
      t: (k: string) => k
    } as unknown as HudFmt
    const none = goalChips({ goals: null, hero: null }, f)
    expect(none.map((c) => c.value)).toEqual(['—', '—', '—'])

    const zhFmt = {
      lang: 'zh-CN',
      units: { h: '小时', min: '分钟' },
      sep: { comma: '，', stop: '。', colon: '：' },
      t: (k: string) => k,
      num: (n: number) => String(n),
      duration: (s: number) => `${String(s)}s`
    } as unknown as HudFmt
    const hero = { level: { level: 3 }, nextRankName: null } as unknown as HudView['hero']
    const goals = {
      nextLevelSec: 57480,
      nextRankSec: 3600,
      nextItem: null
    } as unknown as HudView['goals']
    const zhChip = goalChips({ goals, hero }, zhFmt)[0]
    expect(zhChip).toMatchObject({ kind: 'quantity', value: '16 小时', bare: '16' })
  })

  it('SHELL-02b Compact and Tight move goals/node/mode into Practice options while keeping transport on the bar', async () => {
    mount('zh-CN')
    await screen.findByText('stub home')
    expect(within(screen.getByTestId('goal-level')).getByText(/小时$/)).toBeInTheDocument()
    await act(async () => {
      document.documentElement.dataset.tier = 'medium'
      await Promise.resolve()
    })
    // Medium: the whole value is one bare-quantity text node; title/aria keep the full sentence.
    await waitFor(() =>
      expect(within(screen.getByTestId('goal-level')).getByText(/^\d+$/)).toBeInTheDocument()
    )
    const medium = screen.getByTestId('goal-level')
    expect(medium.textContent).not.toMatch(/时/)
    expect(medium.querySelector('.pq-goal-value')?.childNodes).toHaveLength(1)
    expect(medium.getAttribute('aria-label')).toMatch(/：/)
    expect(medium.getAttribute('title')).toBeTruthy()
    const marker = medium.querySelector('svg.pq-goal-marker')
    expect(marker?.getAttribute('viewBox')).toBe('0 0 8 8')
    expect(marker?.getAttribute('data-size')).toBe('8')

    for (const tier of ['compact', 'tight'] as const) {
      await act(async () => {
        document.documentElement.dataset.tier = tier
        await Promise.resolve()
      })
      const bar = screen.getByTestId('timer-bar')
      for (const id of [
        'timer-start',
        'timer-elapsed',
        'timer-pause',
        'timer-stop',
        'bar-options'
      ]) {
        expect(within(bar).getByTestId(id)).toBeInTheDocument()
      }
      expect(screen.queryByTestId('bar-goals')).toBeNull()
      expect(screen.queryByTestId('timer-node')).toBeNull()
      expect(screen.queryByTestId('timer-mode')).toBeNull()
      await act(async () => {
        screen.getByTestId('bar-options').click()
        await Promise.resolve()
      })
      const panel = screen.getByTestId('bar-options-panel')
      expect(within(panel).getByTestId('timer-node')).toBeInTheDocument()
      expect(within(panel).getByTestId('timer-mode')).toBeInTheDocument()
      expect(within(panel).getByTestId('bar-goals')).toBeInTheDocument()
      expect(within(panel).getByTestId('goal-level')).toHaveTextContent(/小时$/)
      await act(async () => {
        screen.getByTestId('bar-options').click()
        await Promise.resolve()
      })
    }
  })

  it('draws a deterministic star field', () => {
    expect(starField(200, 100)).toEqual(starField(200, 100))
    expect(starField(200, 100).length).toBe(120)
    expect(starField(2000, 1000).length).toBe(120)
  })

  it('goalChips: exact tips, top rank, days, dash', () => {
    const f = {
      lang: 'en',
      units: { h: 'h', min: 'min' },
      sep: { comma: ', ', stop: '. ', colon: ': ' },
      t: (k: string, o?: Record<string, unknown>) => (o ? `${k}|${JSON.stringify(o)}` : k),
      num: (n: number) => String(n),
      duration: (s: number) => `D${String(s)}`
    } as unknown as HudFmt
    const hero = {
      level: { level: 3 },
      nextRankName: null,
      rankName: { en: 'Master', 'zh-CN': '大师' }
    } as unknown as HudView['hero']
    const c = goalChips(
      {
        hero,
        goals: {
          nextLevelSec: 57480,
          nextRankSec: null,
          nextItem: { name: { en: 'X', 'zh-CN': 'X' }, remainingSec: null, remainingDays: 4 }
        } as unknown as HudView['goals']
      },
      f
    )
    expect(c[0]).toMatchObject({ kind: 'quantity', value: '16 h', bare: '16', marker: 'star' })
    expect(c[0].tip).toContain('D57480')
    // Full prints the sentence; Medium (bare) prints the rank name; title and aria keep the sentence
    expect(c[1]).toMatchObject({
      kind: 'text',
      value: 'hud:goals.top',
      bare: 'Master',
      tip: 'hud:goals.top',
      marker: 'flag'
    })
    expect(c[2]).toMatchObject({
      kind: 'quantity',
      value: 'home:home.chain.days|{"count":4}',
      bare: '4',
      marker: 'chest'
    })
    const d = goalChips({ hero, goals: { nextLevelSec: null, nextRankSec: 60, nextItem: null } }, f)
    expect(d[0]).toMatchObject({ kind: 'empty', value: '—', bare: null })
    expect(d[2].tip).toBe('hud:goals.none')
  })

  it('SHELL-04 axe is clean in both languages', async () => {
    const r = mount()
    await screen.findByText('stub home')
    await expectNoAxeViolations(r.container)
  })
})
