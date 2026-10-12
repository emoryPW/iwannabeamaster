// R4b: HomeScene width, anchors, repaint, chain 0, tokens null and a half log.
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { renderWithCore } from '@renderer/data/testing'
import { SkinProvider } from '../../SkinProvider'
import { campLabels, campView } from '../camp/camp.gallery'
import { ANCHORS, anchorX } from '../camp/drawCamp'
import { CampScene } from './HomeScene'
import { HomeScene } from '../../parts'

const at = (w: number, days = 7, best = 24, tokens = 1) =>
  renderWithCore(
    <SkinProvider skin="pixel">
      <CampScene w={w} view={campView(days, best, tokens)} labels={campLabels()} />
    </SkinProvider>
  )

describe('CampScene anchors', () => {
  it.each([256, 322, 520])('places hero and sign by round(w * f) at %i', (w) => {
    at(w)
    const hero = screen.getByTestId('home-camp-hero')
    expect(hero.style.left).toContain(`${anchorX(w, ANCHORS.hero) - 24} *`)
    const sign = screen.getByTestId('camp-sign')
    expect(sign.style.left).toContain(`${anchorX(w, ANCHORS.sign)} *`)
    // the sign (centred, at most 72 wide) stays inside the scene
    expect(anchorX(w, ANCHORS.sign) + 36).toBeLessThanOrEqual(w)
  })
})

describe('HomeScene measurement', () => {
  it('clamps the measured width to 256 and 520', () => {
    const cbs: Array<() => void> = []
    class RO {
      constructor(cb: () => void) {
        cbs.push(cb)
      }
      observe(): void {}
      disconnect(): void {}
    }
    vi.stubGlobal('ResizeObserver', RO)
    const spy = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get')
    const check = (px: number, expected: number): void => {
      spy.mockReturnValue(px)
      const { unmount } = renderWithCore(
        <SkinProvider skin="pixel">
          <HomeScene view={campView(7, 24)} labels={campLabels()} />
        </SkinProvider>
      )
      const hero = screen.getByTestId('home-camp-hero')
      expect(hero.style.left).toContain(`${anchorX(expected, ANCHORS.hero) - 24} *`)
      unmount()
    }
    check(100, 256)
    check(5000, 520)
    spy.mockRestore()
    vi.unstubAllGlobals()
  })
})

describe('CampScene content', () => {
  it('tokens null draws no rest pips', () => {
    const view = { ...campView(7, 24), tokens: null }
    render(
      <SkinProvider skin="pixel">
        <CampScene w={322} view={view} labels={campLabels()} />
      </SkinProvider>
    )
    expect(screen.queryByTestId('rest-pips')).toBeNull()
  })
  it('chain 0 has no lit log and a dim flame', () => {
    const { container } = at(322, 0, 0)
    expect(
      screen.queryAllByTestId('camp-log').filter((l) => l.dataset.state === 'lit')
    ).toHaveLength(0)
    expect(container.querySelector('.pq-emblem-dim')).not.toBeNull()
  })
  it('a half log reaches the scene', () => {
    at(322, 7, 120)
    expect(screen.getAllByTestId('camp-log').some((l) => l.dataset.state === 'half')).toBe(true)
  })
})

describe('CampScene pre-translated words', () => {
  it('names the flame and the tents from the labels, with no count/cap text', () => {
    const labels = { ...campLabels(), flame: 'Flame words', tokens: 'Tents words' }
    renderWithCore(
      <SkinProvider skin="pixel">
        <CampScene w={322} view={campView(7, 24, 1)} labels={labels} />
      </SkinProvider>
    )
    expect(screen.getByLabelText('Flame words')).toBeTruthy()
    expect(screen.getByLabelText('Tents words')).toBeTruthy()
    expect(screen.queryByLabelText(/\d\/\d/)).toBeNull()
  })
})
