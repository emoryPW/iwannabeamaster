// Test support: the WALL-F1 contract every AchievementWall implementation must satisfy
// (scr/achievements 8). `runWallContract(Component)` registers a `describe` block; R3e runs the
// same suite against the pixel wall. Not a test file itself, so it must not import data/app code:
// the calling *.test.tsx injects the test API (vitest, testing-library, axe) and the i18n provider,
// so that an eager glob of this file in the production renderer pulls in nothing but react.
import { useState } from 'react'
import type { AchievementItemView, AchievementSetView } from '@shared/questViews'
import type { AchievementWallProps } from '../types'
import type { ComponentType, ReactNode } from 'react'

const SIZES = { hours: 12, water: 12, flame: 65, days: 22 } as const
const FAMILY = { hours: 'HOURS', water: 'TOTAL_HOURS', flame: 'STREAK', days: 'OTHER' } as const

export function makeWallSets(): AchievementSetView[] {
  return (Object.keys(SIZES) as (keyof typeof SIZES)[]).map((id) => {
    const items: AchievementItemView[] = Array.from({ length: SIZES[id] }, (_, n) => {
      const state: AchievementItemView['state'] =
        n < 3 ? 'earned' : n === 3 ? 'next' : n === SIZES[id] - 1 ? 'hidden' : 'locked'
      return {
        key: `${id.toUpperCase()}_${n + 1}`,
        name: state === 'hidden' ? '???' : `${id} item ${n + 1}`,
        description: `Description ${id} ${n + 1}`,
        family: FAMILY[id],
        n: id === 'days' ? null : n + 1,
        tier: ((n % 4) + 1) as 1 | 2 | 3 | 4,
        glyph: 'star',
        state,
        progress: id === 'days' ? null : { value: 234 * 3600, threshold: 300 * 3600, ratio: 0.78 },
        earnedOn: state === 'earned' ? '10/5/2026' : null,
        isNew: state === 'earned' && n === 0,
        sync: state === 'earned' ? (['waiting', 'sent', 'found'] as const)[n % 3] : null,
        inGameOnly: id === 'flame' && n > 40,
        edited: id === 'hours' && n === 1
      }
    })
    return {
      id,
      earned: items.filter((i) => i.state === 'earned').length,
      total: items.length,
      inGameOnly: items.filter((i) => i.inGameOnly).length,
      items
    }
  })
}

export function WallHarness({
  Wall,
  log
}: {
  Wall: ComponentType<AchievementWallProps>
  log?: string[]
}): React.JSX.Element {
  const sets = makeWallSets()
  const [active, setActive] = useState<AchievementSetView['id']>('hours')
  const [key, setKey] = useState<string | null>(null)
  const all = sets.flatMap((s) => s.items)
  const nextItem = sets[0]?.items.find((i) => i.state === 'next')
  return (
    <Wall
      sets={sets}
      activeSet={active}
      selectedKey={key}
      onSelect={(k) => {
        log?.push(k)
        setKey(k)
      }}
      onSetChange={setActive}
      summary={{ earned: all.filter((i) => i.state === 'earned').length, total: all.length }}
      next={nextItem ? { item: nextItem, remainingSec: 65.52 * 3600, remainingDays: null } : null}
      recent={all.filter((i) => i.state === 'earned').slice(0, 2)}
      detailFooter={<a href="#/honest">How credit works</a>}
    />
  )
}

type Testing = typeof import('@testing-library/react')
type UserEvent = ReturnType<(typeof import('@testing-library/user-event'))['default']['setup']>

export interface WallContractHelpers {
  /** The vitest API: `{ describe, it, expect }` (typed loosely so this file imports nothing). */
  describe: (name: string, fn: () => void) => void
  it: ((name: string, fn: () => unknown, timeout?: number) => void) & {
    skipIf: (c: boolean) => (name: string, fn: () => unknown) => void
  }
  expect: typeof import('vitest').expect
  render: Testing['render']
  screen: Testing['screen']
  within: Testing['within']
  userEvent: (typeof import('@testing-library/user-event'))['default']
  /** `expectNoAxeViolations` from @renderer/data/testing. */
  axe: (container: HTMLElement) => Promise<void>
  /** False while the zh-CN `inv.*` copy is not seeded: the zh test is then skipped. */
  zhSeeded?: boolean
  /** Wraps the wall in the i18n provider for the given language. */
  wrap: (node: ReactNode, lang: 'en' | 'zh-CN') => ReactNode
}

let selections: string[] = []

function mount(
  Wall: ComponentType<AchievementWallProps>,
  h: WallContractHelpers,
  lang: 'en' | 'zh-CN' = 'en'
): ReturnType<Testing['render']> {
  try {
    localStorage.removeItem('iwbam.inv.view')
  } catch {
    // ignore
  }
  selections = []
  return h.render(h.wrap(<WallHarness Wall={Wall} log={selections} />, lang) as React.JSX.Element)
}

/** The slot a focused element belongs to: itself, an ancestor, or a slot inside its list item. */
function slotOf(el: Element | null): string | null {
  if (!el) return null
  const own = el.closest('[data-testid^="achievement-"]')
  if (own) return (own as HTMLElement).dataset.testid ?? null
  const inner = el.closest('li')?.querySelector('[data-testid^="achievement-"]')
  return inner ? ((inner as HTMLElement).dataset.testid ?? null) : null
}

export function runWallContract(
  Wall: ComponentType<AchievementWallProps>,
  h: WallContractHelpers
): void {
  const { describe, it, expect, screen, within, userEvent } = h
  const slots = (): HTMLElement[] => screen.queryAllByTestId(/^achievement-/)
  /** Counts the distinct slot keys of the active set, walking `inv-pager-next` when it exists. */
  async function slotKeys(user: UserEvent): Promise<Set<string>> {
    const keys = new Set<string>()
    for (let page = 0; page < 20; page++) {
      for (const el of slots()) keys.add(el.dataset.testid ?? '')
      const nextBtn = screen.queryByTestId<HTMLButtonElement>('inv-pager-next')
      if (!nextBtn || nextBtn.disabled || nextBtn.getAttribute('aria-disabled') === 'true') break
      await user.click(nextBtn)
    }
    return keys
  }
  describe('WALL-F1 wall contract', () => {
    it('renders the tabs with four sets and their counts, and the detail and next windows', async () => {
      const { container } = mount(Wall, h)
      const tabs = within(screen.getByTestId('inv-tabs')).getAllByRole('tab')
      expect(tabs).toHaveLength(4)
      expect(tabs.map((t) => t.textContent)).toEqual([
        expect.stringMatching(/3\/12/),
        expect.stringMatching(/3\/12/),
        expect.stringMatching(/3\/65/),
        expect.stringMatching(/3\/22/)
      ])
      expect(screen.getByTestId('inv-detail')).toBeTruthy()
      expect(screen.getByTestId('inv-next')).toBeTruthy()
      await h.axe(container)
    })

    it('has a slot per item of every set, with ids that do not depend on a page', async () => {
      mount(Wall, h)
      const user = userEvent.setup()
      expect((await slotKeys(user)).size).toBe(12)
      for (const [name, n] of [
        [/^flame/i, 65],
        [/^days/i, 22],
        [/^water/i, 12]
      ] as const) {
        await user.click(within(screen.getByTestId('inv-tabs')).getByRole('tab', { name }))
        expect((await slotKeys(user)).size).toBe(n)
      }
      expect(screen.getByTestId('achievement-WATER_1')).toBeTruthy()
    })

    it('shows an item in the detail window with its badges when it is selected', async () => {
      mount(Wall, h)
      const user = userEvent.setup()
      const slot = screen.getByTestId('achievement-HOURS_2')
      const target =
        slot.matches('button, [tabindex]') || !slot.querySelector('button')
          ? slot
          : (slot.querySelector('button') as HTMLElement)
      const control =
        target.matches('button, [tabindex]') || target !== slot
          ? target
          : ((slot.closest('li')?.querySelector('button') as HTMLElement | null) ?? slot)
      control.focus()
      await user.keyboard('{Enter}')
      const detail = screen.getByTestId('inv-detail')
      expect(within(detail).getByText('hours item 2')).toBeTruthy()
      expect(within(detail).getByTestId('edited')).toBeTruthy()
      expect(within(detail).getByTestId('sync-sent')).toBeTruthy()
    })

    it('toggles to List: a real table with one row per slot of the set, and passes axe', async () => {
      const { container } = mount(Wall, h)
      const user = userEvent.setup()
      expect(screen.queryByTestId('inv-table')).toBeNull()
      await user.click(screen.getByTestId('inv-view-list'))
      const table = screen.getByTestId('inv-table')
      expect(within(table).getByRole('table')).toBeTruthy()
      expect(slots()).toHaveLength(12)
      expect(table.querySelector('tr[data-testid="achievement-HOURS_1"]')).toBeTruthy()
      await h.axe(container)
      await user.click(screen.getByTestId('inv-view-grid'))
      expect(screen.queryByTestId('inv-table')).toBeNull()
    })

    it('reaches and selects all 111 items with the keyboard alone', async () => {
      mount(Wall, h)
      const user = userEvent.setup()
      const names = new Map(
        makeWallSets()
          .flatMap((x) => x.items)
          .map((i) => [`achievement-${i.key}`, i.state === 'hidden' ? '???' : i.name])
      )
      const seen = new Set<string>()
      for (let set = 0; set < 4; set++) {
        const tab = within(screen.getByTestId('inv-tabs')).getAllByRole('tab')[set]
        tab?.focus()
        if (set > 0) await user.keyboard('{Enter}')
        const total = [12, 12, 65, 22][set] ?? 0
        let got = 0
        for (let i = 0; i < 400 && got < total; i++) {
          const inGrid = !!document.activeElement?.closest('[role=grid]')
          if (inGrid) await user.keyboard('{ArrowRight}')
          else await user.tab()
          const key = slotOf(document.activeElement)
          if (!key || seen.has(key)) continue
          await user.keyboard('{Enter}')
          const detail = screen.getByTestId('inv-detail')
          expect(within(detail).getAllByText(names.get(key) ?? 'missing').length).toBeGreaterThan(0)
          seen.add(key)
          got++
        }
        expect(got).toBe(total)
      }
      expect(seen.size).toBe(111)
      expect(new Set(selections).size).toBe(111)
    }, 120_000)

    it.skipIf(h.zhSeeded === false)('shows no English fallback text in zh-CN', () => {
      mount(Wall, h, 'zh-CN')
      const tabs = within(screen.getByTestId('inv-tabs')).getAllByRole('tab')
      expect(tabs[0]?.textContent).toContain('小时')
      expect(screen.getByTestId('inv-view-list').textContent).toBe('列表')
    })
  })
}
