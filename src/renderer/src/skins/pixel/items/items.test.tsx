// ITM-01, ITM-02, SKN-07c: the pixel AchievementItem part (slot, detail, mini), through the facade.
import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { createI18n } from '@renderer/app/i18n'
import { expectNoAxeViolations } from '@renderer/data/testing'
import { AchievementItem } from '../../parts'
import { SkinProvider } from '../../SkinProvider'
import { frameGrid } from './Slot'
import { GALLERY_ITEMS } from './items.gallery'
import type { AchievementItemView } from '@shared/questViews'

const wrap = (node: React.ReactNode, lang: 'en' | 'zh-CN' = 'en'): React.JSX.Element => (
  <I18nextProvider i18n={createI18n(lang)}>
    <SkinProvider skin="pixel">{node}</SkinProvider>
  </I18nextProvider>
)
const base = GALLERY_ITEMS[0]
const states = ['earned', 'next', 'locked', 'hidden'] as const

describe('ITM-01 every state x tier', () => {
  for (const state of states) {
    for (const tier of [1, 2, 3, 4] as const) {
      it(`renders ${state} tier ${tier} at all sizes`, () => {
        const item: AchievementItemView = {
          ...base,
          state,
          tier,
          earnedOn: state === 'earned' ? '10/5/2026' : null,
          name: state === 'hidden' ? '???' : base.name
        }
        for (const size of ['slot', 'detail', 'mini'] as const) {
          const { container, unmount } = render(
            wrap(<AchievementItem item={item} size={size} testId="x" />)
          )
          const root = screen.getByTestId('x')
          expect(root.getAttribute('data-state')).toBe(state)
          expect(root.getAttribute('data-size')).toBe(size)
          expect(container.querySelector('svg')).not.toBeNull()
          unmount()
        }
      })
    }
  }

  it('frames differ by shape across the four tiers, earned and locked', () => {
    for (const locked of [false, true]) {
      const grids = [0, 1, 2, 3].map((t) =>
        frameGrid(t as 0 | 1 | 2 | 3, 40, locked, false).join('/')
      )
      expect(new Set(grids).size).toBe(4)
    }
    for (const size of [28, 48] as const) {
      const grids = [0, 1, 2, 3].map((t) =>
        frameGrid(t as 0 | 1 | 2 | 3, size, false, true).join('/')
      )
      expect(new Set(grids).size).toBe(4)
    }
  })

  it('a hidden item leaks neither its tier nor its name', () => {
    const item: AchievementItemView = {
      ...base,
      state: 'hidden',
      tier: 4,
      name: 'Secret Name',
      description: 'Secret text',
      earnedOn: null
    }
    for (const size of ['slot', 'detail', 'mini'] as const) {
      const { container, unmount } = render(
        wrap(<AchievementItem item={item} size={size} testId="h" />)
      )
      const root = screen.getByTestId('h')
      expect(root.hasAttribute('data-tier')).toBe(false)
      expect(container.textContent).not.toContain('Secret')
      expect(root.getAttribute('aria-label') ?? root.querySelector('h4')?.textContent).toBe('???')
      expect(container.querySelectorAll('[data-icon="item.padlock"]').length).toBeGreaterThan(0)
      unmount()
    }
  })

  it('earned slots carry the date and the data attributes', () => {
    render(
      wrap(
        <AchievementItem
          item={{
            ...base,
            state: 'earned',
            earnedOn: '10/5/2026',
            sync: 'waiting',
            edited: true,
            inGameOnly: true
          }}
          size="slot"
          testId="e"
        />
      )
    )
    const root = screen.getByTestId('e')
    expect(within(root).getByTestId('earned-date').textContent).toBe('10/5/2026')
    expect(root.getAttribute('data-tier')).toBe('1')
    expect(root.getAttribute('data-sync')).toBe('waiting')
    expect(root.hasAttribute('data-edited')).toBe(true)
    expect(root.hasAttribute('data-in-game-only')).toBe(true)
    expect(root.querySelector('h4')?.textContent).toBe(base.name)
  })

  it('detail shows badges as text and has no axe violations', async () => {
    const { container } = render(
      wrap(
        <AchievementItem
          item={{
            ...base,
            state: 'earned',
            earnedOn: '10/5/2026',
            sync: 'sent',
            edited: true,
            inGameOnly: true
          }}
          size="detail"
        />
      )
    )
    for (const id of ['edited', 'in-game-only', 'sync-sent', 'inv-detail-date']) {
      expect(screen.getByTestId(id).textContent?.length).toBeGreaterThan(0)
    }
    await expectNoAxeViolations(container)
  })

  it('renders in Chinese', () => {
    render(
      wrap(<AchievementItem item={{ ...base, state: 'next' }} size="slot" testId="z" />, 'zh-CN')
    )
    expect(screen.getByTestId('z').textContent).toContain('234')
  })
})

describe('ITM-02 progress meter is exact', () => {
  it('234 of 300 h gives 78 % on the slot and the detail', () => {
    const next = GALLERY_ITEMS[5]
    for (const size of ['slot', 'detail'] as const) {
      const { unmount } = render(wrap(<AchievementItem item={next} size={size} />))
      const bar = screen.getByRole('progressbar')
      expect(bar.getAttribute('aria-valuenow')).toBe('234')
      expect(bar.getAttribute('aria-valuemax')).toBe('300')
      expect(within(bar).getByTestId('progress-fill').style.width).toBe('78%')
      expect(
        screen.getByText(size === 'slot' ? '234 / 300 h' : '234 of 300 credited hours')
      ).toBeTruthy()
      unmount()
    }
  })
})

describe('SKN-07c pixel AchievementItem', () => {
  it('is registered by the pixel skin and is not the fallback card', () => {
    render(wrap(<AchievementItem item={base} size="slot" testId="s" />))
    expect(screen.getByTestId('s').className).toContain('pq-item')
  })
})

describe('R4x6 detail next state and description face', () => {
  it('shows a 10-block meter and the credited-hours line', () => {
    render(wrap(<AchievementItem item={GALLERY_ITEMS[5]} size="detail" />))
    const bar = screen.getByRole('progressbar')
    expect(bar.getAttribute('data-variant')).toBe('blocks')
    expect(bar.style.getPropertyValue('--segments')).toBe('10')
    expect(screen.getByTestId('inv-detail-progress').textContent).toBe('234 of 300 credited hours')
  })

  it('uses PQ Text under 80 characters and the reading sans otherwise', () => {
    const short = { ...base, description: 'Practice for 300 hours.' }
    const long = { ...base, description: 'x'.repeat(80) }
    const { container, unmount } = render(wrap(<AchievementItem item={short} size="detail" />))
    expect(container.querySelector('.pq-item-body.pq-text')).toBeTruthy()
    expect(container.querySelector('.pq-item-body.pq-read')).toBeNull()
    unmount()
    const r = render(wrap(<AchievementItem item={long} size="detail" />))
    expect(r.container.querySelector('.pq-item-body.pq-read')).toBeTruthy()
  })
})
