// ROD-01 to ROD-03, SKN-07c: the pixel RankTrack and DayRing, rendered through the facade in the pixel skin.
import { describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import { createI18n } from '@renderer/app/i18n'
import { expectNoAxeViolations } from '@renderer/data/testing'
import { dayRingDots } from '@core/views/questLists'
import { REGIONS, fogPercent } from '@shared/regions'
import { SkinProvider } from '../../SkinProvider'
import { DayRing, RankTrack } from '../../parts'
import { campHero } from '../camp/camp.gallery'
import { RoadTiers, demoRegions } from './road.gallery'
import { layoutFor, signBox, stripLit, tokenX } from './tiles'

const wrap = (node: React.ReactNode, lang: 'en' | 'zh-CN' = 'en'): React.JSX.Element => (
  <I18nextProvider i18n={createI18n(lang)}>
    <SkinProvider skin="pixel">{node}</SkinProvider>
  </I18nextProvider>
)
const track = (
  lang: 'en' | 'zh-CN',
  extra: { showTable?: boolean; compact?: boolean; density?: 'full' | 'medium' } = {}
): React.JSX.Element =>
  wrap(
    <RankTrack
      regions={demoRegions(4)}
      position={4.092}
      trueScalePct={2.73}
      showTable={extra.showTable ?? false}
      compact={extra.compact}
      {...(extra.density ? { density: extra.density } : {})}
    />,
    lang
  )

const withWidths = (client: number, run: () => void): void => {
  const proto = HTMLElement.prototype
  const keys = ['scrollWidth', 'clientWidth', 'offsetLeft', 'offsetWidth']
  const saved = keys.map((k) => [k, Object.getOwnPropertyDescriptor(proto, k)] as const)
  const set = (k: string, f: (el: HTMLElement) => number): void => {
    Object.defineProperty(proto, k, {
      configurable: true,
      get: function (this: HTMLElement) {
        return f(this)
      }
    })
  }
  set('scrollWidth', () => 504)
  set('clientWidth', () => client)
  set('offsetWidth', () => 36)
  set('offsetLeft', (el) => (el.classList.contains('pq-road-tile') ? 21 + 42 * 4 - 18 : 0))
  try {
    run()
  } finally {
    for (const [k, d] of saved) {
      if (d) Object.defineProperty(proto, k, d)
      else delete (proto as unknown as Record<string, unknown>)[k]
    }
  }
}

describe('pixel road', () => {
  it('ROD-01 the token x for position 4.092 is 193 at pitch 42, the strip lit width 14', () => {
    expect(tokenX(4.092)).toBe(193)
    expect(tokenX(4.092, layoutFor('medium'))).toBe(193)
    expect(stripLit(2.73)).toBe(14)
    expect(layoutFor('medium').width).toBe(504)
    const { container } = render(track('en'))
    const tok = container.querySelector<HTMLElement>('.pq-road-token')
    expect(tok?.style.getPropertyValue('--n')).toBe('181')
    expect(container.querySelector('[data-testid="road-strip"]')?.getAttribute('data-lit')).toBe(
      '14'
    )
  })

  it('ROD-01 the token renders the hero it is given, a silhouette without one', () => {
    const view = (hero?: typeof campHero | null): React.JSX.Element =>
      wrap(
        <RankTrack
          regions={demoRegions(4)}
          position={4.092}
          trueScalePct={2.73}
          showTable={false}
          hero={hero}
        />
      )
    const { container, rerender } = render(view(campHero))
    const token = (): Element | null => container.querySelector('.pq-road-token')
    expect(token()?.querySelector('[data-silhouette]')).toBeNull()
    expect(token()?.querySelector('svg')).not.toBeNull()
    rerender(view(null))
    expect(token()?.querySelector('[data-silhouette]')).not.toBeNull()
  })

  it('ROD-01 fog is 0, 25, 50, 75 for a hero in region 4 and only over the art', () => {
    const { container } = render(track('en'))
    const fog = REGIONS.map((r) => fogPercent(r.index, 4))
    expect(fog).toEqual([0, 0, 0, 0, 0, 0, 25, 25, 50, 50, 75, 75])
    const tiles = [...container.querySelectorAll('.pq-road-tile')]
    expect(tiles.map((t) => Number(t.getAttribute('data-fog')))).toEqual(fog)
    tiles.forEach((t, i) => expect(t.querySelector('.pq-road-fog') !== null).toBe(fog[i] > 0))
    // names and hours stay outside the dither
    expect(
      container.querySelector('.pq-road-fog')?.closest('.pq-road-sign, .pq-road-hours')
    ).toBeNull()
  })

  it.each(['en', 'zh-CN'] as const)(
    'ROD-02 12 list items with names and hours as text (%s)',
    (lang) => {
      render(track(lang))
      const list = screen.getByRole('list')
      expect(screen.getByTestId('road-scroll').getAttribute('aria-label')).toBeTruthy()
      const items = within(list).getAllByRole('listitem')
      expect(items).toHaveLength(12)
      items.forEach((li, i) => {
        expect(li.getAttribute('data-testid')).toBe(`region-${i}`)
        expect(li.textContent).toContain(REGIONS[i].rankName[lang])
        expect(li.textContent).toContain(REGIONS[i].regionName[lang])
        expect(li.textContent).toContain(REGIONS[i].minHours.toLocaleString(lang))
      })
      expect(screen.getByTestId('region-4').getAttribute('aria-current')).toBe('location')
      expect(document.querySelectorAll('[aria-current="location"]')).toHaveLength(1)
    }
  )

  it.each(['en', 'zh-CN'] as const)('ROD-02 the table shows 12 rows (%s)', (lang) => {
    render(track(lang, { showTable: true }))
    const table = screen.getByTestId('overworld-table')
    expect(table.querySelectorAll('tbody tr')).toHaveLength(12)
    expect(table.querySelectorAll('thead th')).toHaveLength(4)
    expect(document.querySelector('.pq-road-pic')).toBeNull()
    expect(within(table).getByText(REGIONS[4].rankName[lang])).toBeTruthy()
    expect(screen.getAllByRole('region')[0].getAttribute('tabindex')).toBe('0')
  })

  it('the picture is aria-hidden, compact has no signs and a 1 art px strip, medium keeps 36 tiles', () => {
    const { container, rerender } = render(track('en'))
    expect(container.querySelector('.pq-road-pic')?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelectorAll('.pq-road-sign')).toHaveLength(12)
    rerender(track('en', { compact: true, density: 'medium' }))
    const root = container.querySelector<HTMLElement>('.pq-road')
    expect(root?.hasAttribute('data-compact')).toBe(true)
    expect(root?.style.getPropertyValue('--sth')).toBe('1')
    expect(root?.style.getPropertyValue('--rt')).toBe('36')
    expect(container.querySelector('#region-4')).toBeNull()
  })

  it('ROD-04 the end sign chips stay inside the road at every tier', () => {
    for (const compact of [false, true]) {
      const l = layoutFor('full', compact)
      for (let i = 0; i < 12; i++) {
        const b = signBox(i, l)
        expect(b.left).toBeGreaterThanOrEqual(0)
        expect(b.left + b.width).toBeLessThanOrEqual(l.width)
      }
    }
    expect(signBox(0).left).toBe(0)
    expect(signBox(11).left + signBox(11).width).toBe(504)
    expect(signBox(5).left).toBe(21 + 42 * 5 - 41)
    const { container } = render(track('en'))
    const signs = container.querySelectorAll<HTMLElement>('.pq-road-sign')
    expect(signs[0].style.getPropertyValue('--sl')).toBe('0')
    expect(signs[11].style.getPropertyValue('--sl')).toBe(String(504 - 82))
  })

  it('ROD-05 D22: at Medium the road scrolls (keyboard reachable) instead of squeezing', () => {
    const { container } = render(track('en', { density: 'medium' }))
    const box = screen.getByTestId('road-scroll')
    expect(box.getAttribute('tabindex')).toBeNull()
    expect(box.contains(container.querySelector('.pq-road'))).toBe(true)
    expect(container.querySelector<HTMLElement>('.pq-road')?.style.getPropertyValue('--rw')).toBe(
      '504'
    )
    expect(container.querySelector('.pq-road-tile[data-current]')?.getAttribute('data-fog')).toBe(
      '0'
    )
    expect(container.querySelectorAll('.pq-road-tile[data-current]')).toHaveLength(1)
  })

  it('ROD-05c Compact scrolls too, and the gallery frames Compact at 344 like Medium', () => {
    const { container } = render(track('en', { compact: true, density: 'medium' }))
    expect(screen.getByTestId('road-scroll')).not.toBeNull()
    expect(container.querySelector('.pq-road')?.hasAttribute('data-compact')).toBe(true)
    const g = render(<RoadTiers />)
    expect(g.container.querySelectorAll('[data-testid="road-scroll"]')).toHaveLength(3)
    expect(g.container.querySelectorAll('[data-density="full"]')).toHaveLength(1)
  })

  it('ROD-05d the current region is scrolled into view inside the scroller only', () => {
    withWidths(344, () => {
      render(track('en'))
      expect(screen.getByTestId('road-scroll').getAttribute('tabindex')).toBe('0')
      expect(screen.getByTestId('road-scroll').scrollLeft).toBe(17)
    })
    withWidths(504, () => {
      cleanup()
      render(track('en'))
      expect(screen.getByTestId('road-scroll').getAttribute('tabindex')).toBeNull()
    })
  })

  it('ROD-05b Full fits with no tab stop, and the Medium table replaces the scroller', () => {
    render(track('en'))
    expect(screen.getByTestId('road-scroll').getAttribute('tabindex')).toBeNull()
    cleanup()
    render(track('en', { density: 'medium', showTable: true }))
    expect(screen.queryByTestId('road-scroll')).toBeNull()
    expect(screen.getByRole('table')).not.toBeNull()
  })

  it.each(['en', 'zh-CN'] as const)('SKN-07c axe clean, Medium scroller (%s)', async (lang) => {
    let c: HTMLElement | null = null
    withWidths(344, () => {
      c = render(track(lang, { density: 'medium' })).container
    })
    expect(screen.getByTestId('road-scroll').getAttribute('tabindex')).toBe('0')
    await expectNoAxeViolations(c as unknown as HTMLElement)
  })

  it.each(['en', 'zh-CN'] as const)('SKN-07c axe clean, picture and table (%s)', async (lang) => {
    const a = render(track(lang))
    await expectNoAxeViolations(a.container)
    a.unmount()
    const b = render(track(lang, { showTable: true }))
    await expectNoAxeViolations(b.container)
  })
})

describe('pixel day ring', () => {
  const ring = (sec: number, target: number): HTMLElement => {
    const { container } = render(wrap(<DayRing sec={sec} targetSec={target} label="ring" />))
    return container.querySelector('[data-testid="day-ring"]') as HTMLElement
  }
  const counts = (el: HTMLElement): { lit: number; bonus: number; all: number } => ({
    lit: el.querySelectorAll('[data-dot="lit"]').length,
    bonus: el.querySelectorAll('[data-dot="bonus"]').length,
    all: el.querySelectorAll('rect').length
  })

  it('ROD-03 45 of 30 min lights 30 and 15, 0 lights none', () => {
    expect(counts(ring(2700, 1800))).toEqual({ lit: 30, bonus: 15, all: 45 })
    const empty = ring(0, 1800)
    expect(counts(empty)).toEqual({ lit: 0, bonus: 0, all: 30 })
  })

  it('ROD-03 every target from 1 to 1,440 min matches dayRingDots, role img with the label', () => {
    for (let target = 1; target <= 1440; target += 1) {
      for (const sec of [target * 45, target * 75]) {
        const d = dayRingDots(sec, target * 60)
        const { container, unmount } = render(
          wrap(<DayRing sec={sec} targetSec={target * 60} label="ring" />)
        )
        const el = container.querySelector('[data-testid="day-ring"]') as HTMLElement
        expect(counts(el)).toMatchObject({ lit: d.lit, bonus: d.bonus })
        unmount()
      }
    }
    const el = ring(900, 1800)
    expect(el.getAttribute('role')).toBe('img')
    expect(el.getAttribute('aria-label')).toBe('ring')
  }, 120_000)

  it('SKN-07c axe clean', async () => {
    const { container } = render(wrap(<DayRing sec={900} targetSec={1800} label="15 of 30 min" />))
    await expectNoAxeViolations(container)
  })
})
