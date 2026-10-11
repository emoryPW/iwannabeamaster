/* eslint-disable no-restricted-imports -- test reads the stylesheet from disk */
// Character look in the pixel parts: every size, the preview ghost rule, blink frames and the CSS invariants.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { render } from '@testing-library/react'
import { DEFAULT_COSMETICS, type CosmeticsSelection } from '@shared/cosmetics'
import type { HeroView } from '@shared/questViews'
import { SkinProvider } from '../../SkinProvider'
import { part } from '../parts/MasteryPortrait'
import { Stage } from '../celebration/Stage'

const P = part.component
const look = (o: Partial<CosmeticsSelection>): CosmeticsSelection => ({
  ...DEFAULT_COSMETICS,
  ...o
})
const hero = (tier: 0 | 1 | 2 | 3): HeroView =>
  ({
    masteryId: 'm',
    title: 'AI',
    color: null,
    archived: false,
    rankIndex: 4,
    outfit: { tier, nextTier: null, nextAtHours: 0 }
  }) as unknown as HeroView

const css = readFileSync(resolve(__dirname, '../css/character.css'), 'utf8')

describe('look in MasteryPortrait', () => {
  it('face, hair, skin and accessory each change the art or the variables', () => {
    for (const size of ['hud', 'token', 'hero', 'sheet'] as const) {
      const html = (l: CosmeticsSelection): string => {
        const r = render(<P hero={hero(1)} size={size} cosmetics={l} />)
        const out = r.container.innerHTML
        r.unmount()
        return out
      }
      const base = html(look({}))
      expect(html(look({ face: 'masked' }))).not.toBe(base)
      expect(html(look({ hair: 'curly' }))).not.toBe(base)
      expect(html(look({ skin: 'deep' }))).not.toBe(base)
      expect(html(look({ accessory: 'silver-moon' }))).not.toBe(base)
    }
  })

  it('sets cosmetic variables on the container and none for the legacy portrait', () => {
    const a = render(<P hero={hero(2)} size="hud" cosmetics={look({ skin: 'deep' })} />)
    expect(
      a.container
        .querySelector<HTMLElement>('.pq-portrait')
        ?.style.getPropertyValue('--pq-face-skin')
    ).not.toBe('')
    a.unmount()
    const b = render(<P hero={hero(2)} size="hud" />)
    expect(b.container.querySelector<HTMLElement>('.pq-portrait')?.getAttribute('style')).toBeNull()
    expect(b.container.querySelector('.pq-blink')).toBeNull()
  })

  it('reads the look from the skin context when no prop is given', () => {
    const l = look({ face: 'playful', skin: 'light' })
    const r = render(
      <SkinProvider skin="pixel" cosmetics={l}>
        <P hero={hero(0)} size="hero" />
      </SkinProvider>
    )
    expect(r.container.querySelector('[data-look]')).not.toBeNull()
  })

  it('a null hero stays a silhouette unless preview is explicit', () => {
    const ghost = render(<P hero={null} size="hero" cosmetics={look({})} />)
    expect(ghost.container.querySelector('[data-silhouette]')).not.toBeNull()
    expect(ghost.container.querySelector('[data-look]')).toBeNull()
    ghost.unmount()
    const pure = render(<P hero={null} size="hero" cosmetics={look({})} preview />)
    expect(pure.container.querySelector('[data-silhouette]')).toBeNull()
    expect(pure.container.querySelector('[data-tier="0"]')).not.toBeNull()
  })

  it('draws at most two frames; token and animate=false stay static', () => {
    for (const size of ['hud', 'hero', 'sheet'] as const) {
      const r = render(<P hero={hero(1)} size={size} cosmetics={look({})} />)
      expect(r.container.querySelectorAll('.pq-figure svg').length).toBe(2)
      expect(r.container.querySelectorAll('.pq-blink').length).toBe(1)
      r.unmount()
    }
    const tok = render(<P hero={hero(1)} size="token" cosmetics={look({})} />)
    expect(tok.container.querySelectorAll('.pq-blink').length).toBe(0)
    tok.unmount()
    const still = render(<P hero={hero(1)} size="hero" cosmetics={look({})} animate={false} />)
    expect(still.container.querySelectorAll('svg').length).toBe(1)
  })
})

describe('look in the celebration stage', () => {
  const base = { tier: 1 as const, label: 'x', reduceMotion: true, quiet: false }
  it('every stage kind that draws the hero uses the context look', () => {
    for (const kind of ['rankUp', 'master', 'levelUp', 'planted'] as const) {
      const draw = (l?: CosmeticsSelection): string => {
        const r = render(
          <SkinProvider skin="pixel" {...(l ? { cosmetics: l } : {})}>
            <Stage kind={kind} progress={1} rankIndex={3} level={2} {...base} />
          </SkinProvider>
        )
        const out = r.container.innerHTML
        r.unmount()
        return out
      }
      const plain = draw()
      const styled = draw(look({ hair: 'tied', skin: 'deep', accessory: 'leaf-pin' }))
      expect(styled).not.toBe(plain)
      expect(styled).toContain('--pq-face-skin')
      expect(plain).not.toContain('--pq-face-skin')
    }
  })
})

describe('character.css static invariants', () => {
  it('hides the closed frame by default and for reduced motion and hidden windows', () => {
    expect(css).toMatch(/\.pq-blink \{[^}]*visibility: hidden/)
    expect(css).toContain("[data-reduce-motion='on'] .pq-blink")
    expect(css).toContain('prefers-reduced-motion: reduce')
    expect(css).toContain('[data-hidden] .pq-blink')
    expect(css).toMatch(/animation: pq-blink 6s infinite/)
  })
  it('uses no opacity, blur, radius or colour literals', () => {
    expect(css).not.toMatch(/opacity|blur|border-radius|#[0-9a-f]{3,8}\b|rgba?\(/i)
  })
})
