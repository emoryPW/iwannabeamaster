// ICN-01, SKN-07c for the card-album Icon: every icon name has a drawing, labels, tiers, grids.
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ICON_NAMES } from '@shared/iconNames'
import { expectNoAxeViolations } from '@renderer/data/testing'
import { ICON_SHAPES, tileOf } from '../shell/icon-paths'
import { part } from './Icon'

const Icon = part.component

describe('card-album Icon', () => {
  it('draws every semantic icon name', () => {
    for (const name of ICON_NAMES) {
      const shape = ICON_SHAPES[name]
      expect(shape, name).toBeTruthy()
      expect(`${shape?.d ?? ''}${shape?.solid ?? ''}`.length, name).toBeGreaterThan(8)
    }
  })

  it('is decorative without a label and an image with one', async () => {
    const { container } = render(
      <>
        <Icon name="nav.home" />
        <Icon name="nav.plan" label="Plan" />
      </>
    )
    const [plain] = Array.from(container.querySelectorAll('svg'))
    expect(plain.getAttribute('aria-hidden')).toBe('true')
    expect(plain.getAttribute('role')).toBeNull()
    expect(screen.getByRole('img', { name: 'Plan' })).toBeTruthy()
    await expectNoAxeViolations(container)
  })

  it('uses the requested size, the 44 grid for regions and the tier as data', () => {
    const { container } = render(
      <>
        <Icon name="nav.stats" size={24} />
        <Icon name="region.5" size={32} tier={3} />
        <Icon name="state.done" tier="done" />
      </>
    )
    const [a, b, c] = Array.from(container.querySelectorAll('svg'))
    expect(a.getAttribute('width')).toBe('24')
    expect(a.getAttribute('viewBox')).toBe('0 0 24 24')
    expect(b.getAttribute('viewBox')).toBe('0 0 44 44')
    expect(b.getAttribute('data-tier')).toBe('3')
    expect(c.getAttribute('data-tier')).toBe('done')
    expect(c.getAttribute('width')).toBe('18')
  })

  it('draws strokes in currentColor and never a fixed colour', () => {
    const { container } = render(<Icon name="glyph.flame" size={32} />)
    const glyph = container.querySelector('g.ca-glyph')
    expect(glyph?.getAttribute('stroke')).toBe('currentColor')
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,6}/i)
  })

  it('puts navigation, skill, class, glyph and set names on a candy tile, the rest bare', () => {
    expect(tileOf('nav.home')).toBe('lemon')
    expect(tileOf('skill.math')).toBeTruthy()
    expect(tileOf('ui.close')).toBeNull()
    expect(tileOf('state.done')).toBeNull()
    expect(tileOf('region.3')).toBeNull()
    const { container } = render(
      <>
        <Icon name="nav.plan" />
        <Icon name="ui.plus" />
      </>
    )
    const [tiled, bare] = Array.from(container.querySelectorAll('svg'))
    expect(tiled.getAttribute('data-tiled')).toBe('mint')
    expect(tiled.querySelector('rect.ca-tile')).toBeTruthy()
    expect(bare.hasAttribute('data-tiled')).toBe(false)
    expect(bare.querySelector('rect')).toBeNull()
  })

  it('draws nothing for an unknown name', () => {
    const { container } = render(<Icon name={'nav.nowhere' as never} />)
    expect(container.querySelector('svg')).toBeNull()
  })
})
