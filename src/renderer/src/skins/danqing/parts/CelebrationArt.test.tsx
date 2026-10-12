// S6: danqing CelebrationArt, the CEL-04 matrix (Reduce Motion = static card without canvas, Quiet = no picture).
import { screen } from '@testing-library/react'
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

describe('danqing CelebrationArt', () => {
  it.each(KINDS)('%s draws one labelled picture, SVG and CSS only', (kind) => {
    const c = draw({ kind })
    const stage = c.querySelector('[data-testid="celebration-stage"]')
    expect(stage).not.toBeNull()
    expect(stage).toHaveAttribute('role', 'img')
    expect(stage).toHaveAttribute('aria-label', 'A label')
    expect(stage).toHaveAttribute('data-kind', kind)
    expect(c.querySelector('canvas')).toBeNull()
    expect(c.querySelector('.dq-cel-art')).toHaveAttribute('aria-hidden', 'true')
    expect(stage?.classList.contains('dq-anim')).toBe(true)
  })

  it.each(KINDS)('%s: Reduce Motion is the final frame (no animation class, no canvas)', (kind) => {
    const c = draw({ kind, reduceMotion: true })
    const stage = c.querySelector('[data-testid="celebration-stage"]')
    expect(stage).toHaveAttribute('data-motion', 'off')
    expect(c.querySelector('.dq-anim')).toBeNull()
    expect(c.querySelector('.dq-fall, .dq-rise')).toBeNull()
    expect(c.querySelector('canvas')).toBeNull()
  })

  it.each([...KINDS, 'light' as const])('%s: Quiet draws no picture at all', (kind) => {
    const c = draw({ kind, quiet: true })
    expect(c.querySelector('svg, img, canvas, [role="img"]')).toBeNull()
    expect(c.textContent).toBe('')
  })

  it('rankUp lights a new mountain gate numbered by rank, past gates are cinnabar', () => {
    const c = draw({ kind: 'rankUp', rankIndex: 4 })
    expect(
      c.querySelector('.dq-lit [data-testid="celebration-gate"][data-state="cur"]')
    ).not.toBeNull()
    expect(c.querySelectorAll('[data-state="past"]')).toHaveLength(4)
    expect(c.querySelector('svg text')?.textContent).toBe('5')
    expect(c.querySelectorAll('[data-testid="celebration-ribbon"]').length).toBeGreaterThan(0)
  })

  it('master is the summit pavilion at dawn with a gilt seal, 12', () => {
    const c = draw({ kind: 'master', tier: 4, rankIndex: 11 })
    expect(c.querySelector('.dq-sun')).not.toBeNull()
    expect(c.querySelector('[data-testid="celebration-pavilion"]')).not.toBeNull()
    expect(c.querySelector('[data-testid="celebration-seal"] text')?.textContent).toBe('12')
  })

  it('streak lights the lantern when there are days, with a plate of the count', () => {
    const lit = draw({ kind: 'streak', days: 12 })
    expect(lit.querySelector('[data-testid="celebration-lantern"][data-lit]')).not.toBeNull()
    expect(lit.querySelector('rect + text')?.textContent).toBe('12')
    expect(lit.querySelectorAll('.dq-lantern').length).toBeGreaterThan(0)
    const dark = draw({ kind: 'streak', days: 0 })
    expect(dark.querySelectorAll('[data-testid="celebration-lantern"][data-lit]')).toHaveLength(0)
  })

  it('levelUp stamps a gilt seal with the level', () => {
    const c = draw({ kind: 'levelUp', level: 21 })
    expect(c.querySelector('[data-testid="celebration-levelseal"]')?.textContent).toBe('Lv21')
  })

  it('planted builds the camp with the progress and is deterministic', () => {
    const at = (progress: number) =>
      draw({ kind: 'planted', progress }).querySelector('[data-testid="celebration-camp"]')
    expect(at(0)).toHaveAttribute('data-step', '0')
    expect(at(1)).toHaveAttribute('data-step', '6')
    expect(at(1)?.innerHTML).toContain('celebration-scholar')
    expect(at(0)?.innerHTML).not.toContain('celebration-scholar')
    expect(at(0.5)?.innerHTML).toBe(at(0.5)?.innerHTML)
  })

  it('a glyph achievement shows the item, a rank achievement the gate and the rank seal', () => {
    const glyph = draw({ kind: 'achievement', rankIndex: undefined, glyph: 'flag' })
    expect(glyph.querySelector('.dq-cel-item')).not.toBeNull()
    const ranked = draw({ kind: 'achievement', rankIndex: 3 })
    expect(ranked.querySelector('[data-testid="celebration-gate"]')).not.toBeNull()
    expect(ranked.querySelector('[data-testid="celebration-seal"] text')?.textContent).toBe('4')
  })

  it('more tiers rain more petals, ribbon flecks from tier 3, streaks and masters send lanterns up', () => {
    const count = (
      tier: 1 | 2 | 3 | 4,
      sel: string,
      kind: CelebrationArtProps['kind'] = 'achievement'
    ) => draw({ kind, rankIndex: undefined, tier }).querySelectorAll(sel).length
    expect(count(4, '.dq-petal')).toBeGreaterThan(count(1, '.dq-petal'))
    expect(count(2, '.dq-streamer')).toBe(0)
    expect(count(4, '.dq-streamer')).toBeGreaterThan(0)
    expect(count(1, '.dq-lantern')).toBe(0)
    expect(count(1, '.dq-lantern', 'streak')).toBeGreaterThan(0)
    expect(count(4, '.dq-lantern', 'master')).toBeGreaterThan(0)
  })

  it('light draws a small seal: level number, icon, day ring or signpost; round T1, square T2', () => {
    const level = draw({ kind: 'light', tier: 1, lightSize: 16, lightGlyph: null, level: 9 })
    const seal = level.querySelector('[data-testid="celebration-seal"]')
    expect(seal).toHaveAttribute('data-shape', 'round')
    expect(seal?.textContent).toBe('9')
    const banner = draw({ kind: 'light', tier: 2, lightSize: 24, lightGlyph: 'dayRing' })
    const b = banner.querySelector('[data-testid="celebration-seal"]')
    expect(b).toHaveAttribute('data-shape', 'square')
    expect(b).toHaveAttribute('data-size', '24')
    expect(b?.querySelector('svg')).not.toBeNull()
    expect(
      draw({ kind: 'light', tier: 1, lightGlyph: 'signpost' }).querySelector('svg')
    ).not.toBeNull()
  })

  it('is the part the danqing skin resolves through the provider', async () => {
    const { CelebrationArt } = await import('../../parts')
    renderWithCore(
      <SkinProvider skin="danqing">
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
    expect(await screen.findByTestId('celebration-stage')).toHaveAttribute('role', 'img')
    expect(screen.getByTestId('celebration-stage').querySelector('.dq-cel-art')).not.toBeNull()
  })
})
