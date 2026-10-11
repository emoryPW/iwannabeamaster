// CEL-A1, CEL-A2, SKN-07c: the pixel CelebrationArt part and the camp setup frames.
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { I18nextProvider } from 'react-i18next'
import { createI18n } from '@renderer/app/i18n'
import { CelebrationArt } from '../../parts'
import { SkinProvider } from '../../SkinProvider'
import type { CelebrationArtProps } from '../../types'
import { CAMP_STEPS, campBackdrop, campSetupFrame, tentGrid } from './campSetup'
import { expectNoAxeViolations } from '@renderer/data/testing'
import stageSource from './Stage.tsx?raw'
import { part } from '../parts/CelebrationArt'

const base: CelebrationArtProps = {
  kind: 'rankUp',
  tier: 3,
  label: 'The art',
  rankIndex: 3,
  reduceMotion: false,
  quiet: false
}
const KINDS = ['rankUp', 'levelUp', 'achievement', 'streak', 'master', 'planted'] as const

function renderArt(props: Partial<CelebrationArtProps>) {
  return render(
    <I18nextProvider i18n={createI18n('en')}>
      <SkinProvider skin="pixel">
        <CelebrationArt {...base} {...props} />
      </SkinProvider>
    </I18nextProvider>
  )
}

describe('CEL-A1 every kind renders one labelled image and no canvas', () => {
  it('registers as a pixel part', () => {
    expect(part.name).toBe('CelebrationArt')
  })
  for (const kind of KINDS) {
    it(`${kind}: normal and Reduce Motion`, async () => {
      for (const reduceMotion of [false, true]) {
        const { container, unmount } = renderArt({
          kind,
          reduceMotion,
          days: 30,
          level: 20,
          progress: 0.5
        })
        expect(await screen.findAllByRole('img', { name: 'The art' })).toHaveLength(1)
        expect(container.querySelectorAll('[role="img"]')).toHaveLength(1)
        expect(container.querySelector('canvas')).toBeNull()
        unmount()
      }
    })
    it(`${kind}: Quiet renders nothing pictorial`, () => {
      const { container } = renderArt({ kind, quiet: true })
      expect(container.querySelector('canvas')).toBeNull()
      expect(container.querySelector('[role="img"]')).toBeNull()
      expect(container.querySelector('svg')).toBeNull()
    })
  }
  it('Reduce Motion drops the second halo frame', () => {
    const on = renderArt({ kind: 'master' })
    expect(on.container.querySelectorAll('.pq-cel-halo')).toHaveLength(2)
    on.unmount()
    const off = renderArt({ kind: 'master', reduceMotion: true })
    expect(off.container.querySelectorAll('.pq-cel-halo')).toHaveLength(1)
  })
  it('a streak lights min(days, 24) logs', () => {
    const a = renderArt({ kind: 'streak', days: 9 })
    expect(a.container.querySelectorAll('[data-testid="celebration-log"]')).toHaveLength(9)
    a.unmount()
    const b = renderArt({ kind: 'streak', days: 400 })
    expect(b.container.querySelectorAll('[data-testid="celebration-log"]')).toHaveLength(24)
    b.unmount()
    const c = renderArt({ kind: 'streak', days: 0 })
    expect(c.container.querySelectorAll('[data-testid="celebration-log"]')).toHaveLength(0)
  })
})

describe('SKN-07c axe, no text on the picture, no data or features import', () => {
  for (const kind of KINDS) {
    it(`${kind}: axe clean and text only inside chips`, async () => {
      const { container } = renderArt({
        kind,
        days: 30,
        level: 20,
        progress: 0.5,
        outfitChanged: true
      })
      await screen.findAllByRole('img', { name: 'The art' })
      await expectNoAxeViolations(container)
      const bad = [...container.querySelectorAll('.pq-cel-art *')].filter(
        (el) =>
          [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()) &&
          !el.closest(
            '.pq-cel-chip, .pq-cel-num, .pq-item[data-size="detail"] > :not(:first-child)'
          )
      )
      expect(bad).toHaveLength(0)
    })
  }
  it('a tier 4 streak draws the halo pair', () => {
    const a = renderArt({ kind: 'streak', tier: 4, days: 5 })
    expect(a.container.querySelectorAll('.pq-cel-halo')).toHaveLength(2)
    a.unmount()
    const b = renderArt({ kind: 'streak', tier: 4, days: 5, reduceMotion: true })
    expect(b.container.querySelectorAll('.pq-cel-halo')).toHaveLength(1)
  })
  it('Stage imports nothing from data or features', () => {
    expect(stageSource).not.toMatch(/@renderer\/(data|features)/)
  })
})

describe('CEL-A2 camp setup frames', () => {
  it('step 0 is empty sky and step 18 is the full camp', () => {
    const a = campSetupFrame(0, 5)
    expect(a).toMatchObject({ level: 0, tent: 0, logs: 0, flame: 0, heroX: null, stars: [] })
    expect(new Set(campBackdrop(0).join(''))).toEqual(new Set(['K']))
    const f = campSetupFrame(CAMP_STEPS, 5)
    expect(f).toMatchObject({ level: 1, tent: 4, logs: 7, flame: 3, full: true })
    expect(f.heroX).not.toBeNull()
    expect(f.stars).toHaveLength(12)
    expect(campSetupFrame(99, 5)).toEqual(f)
  })
  it('every step is deterministic and progress is monotonic', () => {
    let prev = campSetupFrame(0, 3)
    for (let s = 0; s <= CAMP_STEPS; s++) {
      const a = campSetupFrame(s, 3)
      expect(a).toEqual(campSetupFrame(s, 3))
      expect(a.tent).toBeGreaterThanOrEqual(prev.tent)
      expect(a.logs).toBeGreaterThanOrEqual(prev.logs)
      expect(a.flame).toBeGreaterThanOrEqual(prev.flame)
      expect(a.level).toBeGreaterThanOrEqual(prev.level)
      prev = a
    }
    expect(campSetupFrame(18, 1).stars).not.toEqual(campSetupFrame(18, 2).stars)
  })
  it('the tent rises by quarters from the bottom', () => {
    const rows = (q: number): number => tentGrid(q).filter((r) => /[^.]/.test(r)).length
    expect([0, 1, 2, 3, 4].map(rows)).toEqual([0, 7, 14, 21, 28])
  })
  it('the planted stage reflects progress', () => {
    const { container } = renderArt({ kind: 'planted', progress: 1 })
    expect(
      container.querySelector('[data-testid="celebration-camp"]')?.getAttribute('data-step')
    ).toBe('18')
  })
})
