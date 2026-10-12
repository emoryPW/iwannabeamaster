// S6: card-album CelebrationArt, the CEL-04 matrix (Reduce Motion = final frame without canvas, Quiet = no picture).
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

describe('card-album CelebrationArt', () => {
  it.each(KINDS)('%s draws one labelled picture, no canvas', (kind) => {
    const c = draw({ kind })
    const stage = c.querySelector('[data-testid="celebration-stage"]')
    expect(stage).not.toBeNull()
    expect(stage).toHaveAttribute('role', 'img')
    expect(stage).toHaveAttribute('aria-label', 'A label')
    expect(stage).toHaveAttribute('data-kind', kind)
    expect(c.querySelector('canvas')).toBeNull()
    expect(c.querySelector('.ca-cel-art')).toHaveAttribute('aria-hidden', 'true')
    expect(stage?.classList.contains('ca-anim')).toBe(true)
  })

  it.each(KINDS)('%s: Reduce Motion is the final frame (no animation class, no canvas)', (kind) => {
    const c = draw({ kind, reduceMotion: true })
    const stage = c.querySelector('[data-testid="celebration-stage"]')
    expect(stage).toHaveAttribute('data-motion', 'off')
    expect(c.querySelector('.ca-anim')).toBeNull()
    expect(c.querySelector('.ca-fall, .ca-flip, .ca-holo')).toBeNull()
    expect(c.querySelector('canvas')).toBeNull()
  })

  it.each([...KINDS, 'light' as const])('%s: Quiet draws no picture at all', (kind) => {
    const c = draw({ kind, quiet: true })
    expect(c.querySelector('svg, img, canvas, [role="img"]')).toBeNull()
    expect(c.textContent).toBe('')
  })

  it('rankUp flips the next rank card face-up, numbered by rank, with a holo burst and a locked card after it', () => {
    const c = draw({ kind: 'rankUp', rankIndex: 4 })
    const card = c.querySelector('[data-testid="celebration-card"]')
    expect(card?.querySelector('.ca-flip')).not.toBeNull()
    expect(card?.querySelector('.ca-card-back')).not.toBeNull()
    expect(card?.querySelector('.ca-card-num')?.textContent).toBe('5')
    expect(c.querySelector('[data-testid="celebration-holo"]')).not.toBeNull()
    expect(c.querySelector('[data-testid="celebration-back"]')).not.toBeNull()
    const still = draw({ kind: 'rankUp', rankIndex: 4, reduceMotion: true })
    expect(still.querySelector('[data-testid="celebration-card"] .ca-flip')).toBeNull()
    expect(still.querySelector('[data-testid="celebration-holo"]')).toBeNull()
  })

  it('master is a full-art gold card numbered 12', () => {
    const c = draw({ kind: 'master', tier: 4, rankIndex: 11 })
    const card = c.querySelector('.ca-full-art')
    expect(card).toHaveAttribute('data-candy', 'gold')
    expect(card?.querySelector('.ca-card-num')?.textContent).toBe('12')
    expect(c.querySelector('.ca-rays')).not.toBeNull()
  })

  it('streak lights the flame when there are days, with a plate of the count and an ember per day', () => {
    const lit = draw({ kind: 'streak', days: 12 })
    expect(lit.querySelector('[data-testid="celebration-flame"] [data-lit]')).not.toBeNull()
    expect(lit.querySelector('.ca-card-num')?.textContent).toBe('12')
    expect(lit.querySelectorAll('.ca-embers > i')).toHaveLength(12)
    const dark = draw({ kind: 'streak', days: 0 })
    expect(dark.querySelectorAll('[data-lit]')).toHaveLength(0)
    expect(draw({ kind: 'streak', days: 90 }).querySelectorAll('.ca-embers > i')).toHaveLength(24)
  })

  it('levelUp slaps a sticker with the level on it', () => {
    const c = draw({ kind: 'levelUp', level: 21 })
    expect(c.querySelector('[data-testid="celebration-sticker"]')?.textContent).toBe('Lv 21')
  })

  it('planted fills the album slots with the progress and is deterministic', () => {
    const at = (progress: number) =>
      draw({ kind: 'planted', progress }).querySelector('[data-testid="celebration-camp"]')
    expect(at(0)).toHaveAttribute('data-step', '0')
    expect(at(1)).toHaveAttribute('data-step', '6')
    expect(at(1)?.querySelectorAll('[data-filled]')).toHaveLength(6)
    expect(at(0)?.querySelectorAll('[data-filled]')).toHaveLength(0)
    expect(at(0.5)?.innerHTML).toBe(at(0.5)?.innerHTML)
  })

  it('a glyph achievement shows the item card, a rank achievement the rank card', () => {
    const glyph = draw({ kind: 'achievement', rankIndex: undefined, glyph: 'flag' })
    expect(glyph.querySelector('[data-testid="celebration-item"]')).not.toBeNull()
    const ranked = draw({ kind: 'achievement', rankIndex: 3 })
    expect(ranked.querySelector('[data-testid="celebration-card"]')).not.toBeNull()
  })

  it('more tiers rain more candy pieces, gold foil from tier 3', () => {
    const count = (tier: 1 | 2 | 3 | 4, sel: string) =>
      draw({ kind: 'achievement', rankIndex: undefined, tier }).querySelectorAll(sel).length
    expect(count(4, '.ca-fleck')).toBeGreaterThan(count(1, '.ca-fleck'))
    expect(count(2, '.ca-fleck--gold')).toBe(0)
    expect(count(4, '.ca-fleck--gold')).toBeGreaterThan(0)
  })

  it('light draws a mini card: level number, icon, day ring or signpost; mint T1, lemon-gold T2', () => {
    const level = draw({ kind: 'light', tier: 1, lightSize: 16, lightGlyph: null, level: 9 })
    const card = level.querySelector('[data-testid="celebration-seal"]')
    expect(card).toHaveAttribute('data-grade', 'plain')
    expect(card?.textContent).toBe('9')
    const banner = draw({ kind: 'light', tier: 2, lightSize: 24, lightGlyph: 'dayRing' })
    const b = banner.querySelector('[data-testid="celebration-seal"]')
    expect(b).toHaveAttribute('data-grade', 'gold')
    expect(b).toHaveAttribute('data-size', '24')
    expect(b?.querySelector('svg')).not.toBeNull()
    expect(
      draw({ kind: 'light', tier: 1, lightGlyph: 'signpost' }).querySelector('svg')
    ).not.toBeNull()
  })

  it('is the part the card-album skin resolves through the provider', async () => {
    const { CelebrationArt } = await import('../../parts')
    renderWithCore(
      <SkinProvider skin="card-album">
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
    expect(screen.getByTestId('celebration-stage').querySelector('.ca-cel-art')).not.toBeNull()
  })
})
