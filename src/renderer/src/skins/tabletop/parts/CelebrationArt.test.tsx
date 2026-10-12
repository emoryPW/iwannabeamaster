// S6: tabletop CelebrationArt, the CEL-04 matrix (Reduce Motion = static card without canvas, Quiet = no picture).
import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithCore } from '@renderer/data/testing'
import { SkinProvider } from '../../SkinProvider'
import { part } from './CelebrationArt'
import type { CelebrationArtProps } from '../../types'

const KINDS: CelebrationArtProps['kind'][] = [
  'rankUp',
  'levelUp',
  'achievement',
  'streak',
  'master',
  'planted'
]

function draw(over: Partial<CelebrationArtProps>) {
  const props: CelebrationArtProps = {
    kind: 'rankUp',
    tier: 2,
    label: 'A label',
    rankIndex: 4,
    level: 7,
    days: 12,
    progress: 0.5,
    reduceMotion: false,
    quiet: false,
    ...over
  }
  const CelebrationArt = part.component
  return renderWithCore(<CelebrationArt {...props} />).container
}

describe('tabletop CelebrationArt', () => {
  it.each(KINDS)('%s draws one labelled picture, SVG and CSS only', (kind) => {
    const c = draw({ kind })
    const stage = c.querySelector('[data-testid="celebration-stage"]')
    expect(stage).not.toBeNull()
    expect(stage).toHaveAttribute('role', 'img')
    expect(stage).toHaveAttribute('aria-label', 'A label')
    expect(stage).toHaveAttribute('data-kind', kind)
    expect(c.querySelector('canvas')).toBeNull()
    expect(c.querySelector('.tt-cel-art')).toHaveAttribute('aria-hidden', 'true')
    expect(stage?.classList.contains('tt-anim')).toBe(true)
  })

  it.each(KINDS)('%s: Reduce Motion is the final frame (no animation class, no canvas)', (kind) => {
    const c = draw({ kind, reduceMotion: true })
    const stage = c.querySelector('[data-testid="celebration-stage"]')
    expect(stage).toHaveAttribute('data-motion', 'off')
    expect(c.querySelector('.tt-anim')).toBeNull()
    expect(c.querySelector('.tt-fall, .tt-rise')).toBeNull()
    expect(c.querySelector('canvas')).toBeNull()
  })

  it.each([...KINDS, 'light' as const])('%s: Quiet draws no picture at all', (kind) => {
    const c = draw({ kind, quiet: true })
    expect(c.querySelector('svg, img, canvas, [role="img"]')).toBeNull()
    expect(c.textContent).toBe('')
  })

  it('rankUp shows the room tile, the hero token and a wax seal numbered by rank', () => {
    const c = draw({ kind: 'rankUp', rankIndex: 4 })
    expect(c.querySelector('[data-testid="celebration-tile"]')).not.toBeNull()
    expect(c.querySelector('[data-testid="celebration-hero"]')).not.toBeNull()
    expect(c.querySelector('[data-testid="celebration-seal"] text')?.textContent).toBe('5')
  })

  it('master drops a crown on the last room with a gold seal, 12', () => {
    const c = draw({ kind: 'master', tier: 4, rankIndex: 11 })
    expect(c.querySelector('[data-testid="celebration-crown"]')).not.toBeNull()
    expect(c.querySelector('[data-testid="celebration-seal"] text')?.textContent).toBe('12')
  })

  it('streak lights the torch when there are days, with a plate of the count', () => {
    const lit = draw({ kind: 'streak', days: 12 })
    expect(lit.querySelector('[data-testid="celebration-torch"][data-lit]')).not.toBeNull()
    expect(lit.querySelector('rect + text')?.textContent).toBe('12')
    const dark = draw({ kind: 'streak', days: 0 })
    expect(dark.querySelectorAll('[data-testid="celebration-torch"][data-lit]')).toHaveLength(0)
  })

  it('levelUp puts the level on a plate', () => {
    expect(draw({ kind: 'levelUp', level: 21 }).textContent).toContain('Lv 21')
  })

  it('planted builds the camp with the progress and is deterministic', () => {
    const at = (progress: number) =>
      draw({ kind: 'planted', progress }).querySelector('[data-testid="celebration-camp"]')
    expect(at(0)).toHaveAttribute('data-step', '0')
    expect(at(1)).toHaveAttribute('data-step', '6')
    expect(at(1)?.innerHTML).toContain('celebration-hero')
    expect(at(0)?.innerHTML).not.toContain('celebration-hero')
    expect(at(0.5)?.innerHTML).toBe(at(0.5)?.innerHTML)
  })

  it('a glyph achievement shows the item over two d20s, a rank achievement the room tile and a d20', () => {
    const glyph = draw({ kind: 'achievement', rankIndex: undefined, glyph: 'flag' })
    expect(glyph.querySelector('.tt-cel-item')).not.toBeNull()
    expect(glyph.querySelectorAll('[data-testid="celebration-d20"]')).toHaveLength(2)
    const ranked = draw({ kind: 'achievement', rankIndex: 3 })
    expect(ranked.querySelector('[data-testid="celebration-tile"]')).not.toBeNull()
    expect(ranked.querySelector('[data-testid="celebration-d20"]')).not.toBeNull()
  })

  it('more tiers throw more sparks, parchment scraps from tier 3', () => {
    const count = (tier: 1 | 2 | 3 | 4, sel: string) =>
      draw({ kind: 'achievement', rankIndex: undefined, tier }).querySelectorAll(sel).length
    expect(count(4, '.tt-spark')).toBeGreaterThan(count(1, '.tt-spark'))
    expect(count(2, '.tt-scrap')).toBe(0)
    expect(count(4, '.tt-scrap')).toBeGreaterThan(0)
  })

  it('light draws a small seal: level number, icon, day ring or signpost; round brass T1, gilt T2', () => {
    const level = draw({ kind: 'light', tier: 1, lightSize: 16, lightGlyph: null, level: 9 })
    const seal = level.querySelector('[data-testid="celebration-seal"]')
    expect(seal).toHaveAttribute('data-shape', 'round')
    expect(seal?.textContent).toBe('9')
    const banner = draw({ kind: 'light', tier: 2, lightSize: 24, lightGlyph: 'dayRing' })
    const b = banner.querySelector('[data-testid="celebration-seal"]')
    expect(b).toHaveAttribute('data-shape', 'gilt')
    expect(b).toHaveAttribute('data-size', '24')
    expect(b?.querySelector('svg')).not.toBeNull()
    expect(
      draw({ kind: 'light', tier: 1, lightGlyph: 'signpost' }).querySelector('svg')
    ).not.toBeNull()
  })

  it('is the part the tabletop skin resolves through the provider', async () => {
    const { CelebrationArt } = await import('../../parts')
    renderWithCore(
      <SkinProvider skin="tabletop">
        <CelebrationArt
          kind="rankUp"
          tier={1}
          label="Via skin"
          rankIndex={1}
          reduceMotion
          quiet={false}
        />
      </SkinProvider>
    )
    await waitFor(() =>
      expect(screen.getByTestId('celebration-stage').querySelector('.tt-cel-art')).not.toBeNull()
    )
    expect(screen.getByTestId('celebration-stage')).toHaveAttribute('role', 'img')
  })
})
