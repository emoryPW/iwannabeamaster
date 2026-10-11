// POR-01, SKN-07c: the pixel MasteryPortrait part.
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import type { HeroView } from '@shared/questViews'
import { expectNoAxeViolations } from '@renderer/data/testing'
import { SkinProvider } from '../../SkinProvider'
import { part } from '../parts/MasteryPortrait'
import { archivedGrid, nextGlyph, slotWord } from './GearSlot'
import { PortraitGallery } from './portrait.gallery'
import { RankGallery } from './rank.gallery'
import { GEAR, compose } from '../sprites/hero'

const P = part.component
const hero = (tier: 0 | 1 | 2 | 3, archived = false): HeroView =>
  ({
    masteryId: 'm-ai',
    title: 'AI',
    color: null,
    archived,
    outfit: { tier, nextTier: tier === 3 ? null : ((tier + 1) as 1 | 2 | 3), nextAtHours: 250 }
  }) as unknown as HeroView
const slots = ['Head: Cap. Next: Helm', 'Body: Tunic', 'Hand: Staff'] as const
const wrap = (n: React.ReactNode): React.JSX.Element => (
  <SkinProvider skin="pixel">{n}</SkinProvider>
)

describe('POR-01 pixel MasteryPortrait', () => {
  it('renders every size at every tier', () => {
    for (const size of ['hud', 'token', 'hero', 'sheet'] as const)
      for (const t of [0, 1, 2, 3] as const) {
        const { container, unmount } = render(<P hero={hero(t)} size={size} labels={{ slots }} />)
        expect(container.querySelector('svg')).not.toBeNull()
        expect(container.querySelector('[data-tier]')?.getAttribute('data-tier')).toBe(String(t))
        unmount()
      }
  })

  it('picks different art per tier at every size', () => {
    for (const size of ['hud', 'token', 'hero', 'sheet'] as const) {
      const a = render(<P hero={hero(0)} size={size} labels={{ slots }} />)
      const h0 = a.container.innerHTML
      a.unmount()
      const b = render(<P hero={hero(3)} size={size} labels={{ slots }} />)
      expect(b.container.innerHTML).not.toBe(h0)
      b.unmount()
    }
  })

  it('draws the silhouette for a null hero', () => {
    const { container } = render(<P hero={null} size="hero" />)
    expect(container.querySelector('[data-silhouette]')).not.toBeNull()
  })

  it('marks archived at every size and dithers the sprite only', () => {
    for (const size of ['hud', 'token', 'hero'] as const) {
      const r = render(<P hero={hero(1, true)} size={size} />)
      expect(r.container.querySelector('.pq-portrait-archived')).not.toBeNull()
      const archivedHtml = r.container.innerHTML
      r.unmount()
      const n = render(<P hero={hero(1)} size={size} />)
      expect(n.container.innerHTML).not.toBe(archivedHtml)
      n.unmount()
    }
    const sheet = render(<P hero={hero(1, true)} size="sheet" labels={{ slots }} />)
    expect(sheet.container.querySelector('[data-archived]')).not.toBeNull()
    const g = compose(1)
    const a = archivedGrid(g)
    let changed = 0
    g.forEach((row, y) =>
      [...row].forEach((c, x) => {
        const d = a[y][x]
        if (c === '.') expect(d).toBe('.')
        else if (d !== c) changed++
      })
    )
    expect(changed).toBeGreaterThan(0)
  })

  it('sheet slots carry the passed labels and the next silhouette is absent at tier 3', () => {
    const { rerender } = render(<P hero={hero(1)} size="sheet" showNextOutfit labels={{ slots }} />)
    expect(screen.getByRole('img', { name: slots[0] })).toBeTruthy()
    expect(screen.getByRole('img', { name: slots[1] })).toBeTruthy()
    expect(screen.getByRole('img', { name: slots[2] })).toBeTruthy()
    expect(screen.getByTestId('sheet-hero')).toBeTruthy()
    expect(screen.getByTestId('sheet-gear-head')).toBeTruthy()
    expect(screen.getAllByTestId(/^gear-next-/)).toHaveLength(3)
    rerender(<P hero={hero(3)} size="sheet" showNextOutfit labels={{ slots }} />)
    expect(screen.queryAllByTestId(/^gear-next-/)).toHaveLength(0)
    rerender(<P hero={hero(1)} size="sheet" labels={{ slots }} />)
    expect(screen.queryAllByTestId(/^gear-next-/)).toHaveLength(0)
  })

  it('decorative sizes are aria-hidden even with a label', () => {
    for (const size of ['hud', 'token', 'hero'] as const) {
      const { container, unmount } = render(<P hero={hero(0)} size={size} label="x" />)
      expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true')
      unmount()
    }
  })

  it('helpers: slot word and the 10 x 10 silhouette', () => {
    expect(slotWord('Head: Cap')).toBe('Head')
    expect(slotWord('Head')).toBe('Head')
    expect(slotWord('头部：铁盔')).toBe('头部')
    const g = nextGlyph(GEAR[1].head)
    expect(g).toHaveLength(10)
    expect(g.every((r) => r.length === 10)).toBe(true)
  })

  it('SKN-07c renders inside the pixel provider and passes axe', async () => {
    const { container } = render(wrap(<PortraitGallery />))
    expect(container.querySelectorAll('.pq-portrait').length).toBeGreaterThan(20)
    await expectNoAxeViolations(container)
  })
})

describe('POR-02 high-rank regalia', () => {
  const ranked = (rankIndex: number | undefined, archived = false): HeroView =>
    ({ ...hero(3, archived), rankIndex }) as unknown as HeroView
  it('passes the real rank index to every size and keeps archived and low ranks', () => {
    for (const size of ['hud', 'token', 'hero', 'sheet'] as const) {
      const html = (r: number | undefined, a = false): string => {
        const { container, unmount } = render(
          <P hero={ranked(r, a)} size={size} labels={{ slots }} />
        )
        const out = container.innerHTML
        unmount()
        return out
      }
      const plain = html(undefined)
      expect(html(8)).toBe(plain)
      const set = new Set([plain, html(9), html(10), html(11)])
      expect(set.size).toBe(4)
      expect(html(11, true)).not.toBe(html(11))
      expect(html(11, true)).toContain('data-archived')
    }
  })
  it('renders the rank gallery', () => {
    const { getByTestId } = render(wrap(<RankGallery />))
    expect(getByTestId('rank-gallery').querySelectorAll('svg').length).toBeGreaterThan(15)
  })
  it('hero compose with a rank matches what the hero size shows', () => {
    const { container } = render(<P hero={ranked(10)} size="hero" />)
    expect(container.innerHTML).not.toBe(
      render(<P hero={ranked(undefined)} size="hero" />).container.innerHTML
    )
    expect(compose(3, 1, 10)).not.toEqual(compose(3))
  })
})
