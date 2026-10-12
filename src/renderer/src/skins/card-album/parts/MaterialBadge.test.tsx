// MaterialBadge (card-album): the 11 materials, modes, motion suppression, the empty socket and the emblem plate.
import { describe, expect, it, vi, afterEach } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { expectNoAxeViolations } from '@renderer/data/testing'
import { MATERIAL_IDS } from '@shared/materials'
import { part } from './MaterialBadge'
import type { MaterialBadgeProps } from '../../types'

const MaterialBadge = part.component

function badge(over: Partial<MaterialBadgeProps> = {}): React.JSX.Element {
  return (
    <MaterialBadge
      art="gold"
      mode="static"
      size="card"
      label="Gold"
      reduceMotion={false}
      quiet={false}
      {...over}
    />
  )
}

afterEach(() => vi.useRealTimers())

describe('card-album MaterialBadge', () => {
  it.each(MATERIAL_IDS)('%s: a named picture with its own finish and tokens', (id) => {
    const { container } = render(badge({ art: id, label: id }))
    expect(screen.getByRole('img', { name: id })).toBeTruthy()
    const svg = container.querySelector('svg.ca-mat-art')
    expect(svg?.getAttribute('data-material')).toBe(id)
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
    // every finish draws with its own --mat-<id>-<n> tokens
    expect(container.innerHTML).toContain(`--mat-${id}-`)
  })

  it('the 11 finishes are drawn differently', () => {
    const seen = new Set(
      MATERIAL_IDS.map((id) => {
        const { container, unmount } = render(badge({ art: id }))
        const html = (container.querySelector('svg.ca-mat-art') as SVGElement).innerHTML.replace(
          /ca-(rim|face|clip)-[a-zA-Z0-9]+/g,
          ''
        )
        unmount()
        return html
      })
    )
    expect(seen.size).toBe(11)
  })

  it('static: the art alone, no fx layer', () => {
    const { container } = render(badge())
    expect(container.querySelector('.ca-mat-fx')).toBeNull()
    expect(screen.getByTestId('material-badge').dataset.mode).toBe('static')
  })

  it('idle: a shimmer layer that pauses while the badge is off screen', () => {
    const cbs: IntersectionObserverCallback[] = []
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: IntersectionObserverCallback) {
          cbs.push(cb)
        }
        observe(): void {}
        disconnect(): void {}
      }
    )
    const { container } = render(badge({ mode: 'idle' }))
    const fx = container.querySelector<HTMLElement>('.ca-mat-fx')
    expect(fx?.classList.contains('ca-mat-idle')).toBe(true)
    expect(fx?.getAttribute('aria-hidden')).toBe('true')
    expect(fx?.querySelector('.ca-mat-glint')).toBeTruthy()
    expect(fx?.hasAttribute('data-paused')).toBe(false)
    act(() =>
      cbs[0]([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver)
    )
    expect(container.querySelector('.ca-mat-fx')?.hasAttribute('data-paused')).toBe(true)
    vi.unstubAllGlobals()
  })

  it('promotion: a card flip with a holo burst, and reports the end once', () => {
    const end = vi.fn()
    const { container } = render(badge({ mode: 'promotion', size: 'stage', onPromotionEnd: end }))
    const fx = container.querySelector<HTMLElement>('.ca-mat-fx')
    expect(fx?.classList.contains('ca-mat-promotion')).toBe(true)
    expect(fx?.querySelectorAll('.ca-mat-spark').length).toBeGreaterThan(4)
    expect(fx?.querySelector('.ca-mat-burst')).toBeTruthy()
    expect(fx?.querySelector('.ca-mat-back')).toBeTruthy()
    expect(screen.getByTestId('material-badge').dataset.size).toBe('stage')
    expect(end).not.toHaveBeenCalled()
    // a child's animation ending is not the end; jsdom lacks CSS animations, so React listens for the prefixed name
    fireEvent(
      fx?.querySelector('.ca-mat-spark') as Element,
      new Event('webkitAnimationEnd', { bubbles: true })
    )
    expect(end).not.toHaveBeenCalled()
    fireEvent(fx as HTMLElement, new Event('webkitAnimationEnd', { bubbles: true }))
    fireEvent(fx as HTMLElement, new Event('webkitAnimationEnd', { bubbles: true }))
    expect(end).toHaveBeenCalledTimes(1)
  })

  it('promotion also ends by the safety timer when no animation event comes, once', () => {
    vi.useFakeTimers()
    const end = vi.fn()
    render(badge({ mode: 'promotion', onPromotionEnd: end }))
    vi.advanceTimersByTime(5000)
    expect(end).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['reduceMotion', { reduceMotion: true }],
    ['quiet', { quiet: true }]
  ])('%s: no animation, a suppressed promotion ends at once', (_n, flags) => {
    const end = vi.fn()
    const { container } = render(badge({ mode: 'promotion', onPromotionEnd: end, ...flags }))
    expect(container.querySelector('.ca-mat-fx')).toBeNull()
    expect(screen.getByTestId('material-badge').dataset.mode).toBe('static')
    expect(end).toHaveBeenCalledTimes(1)
    const idle = render(badge({ mode: 'idle', ...flags }))
    expect(idle.container.querySelector('.ca-mat-fx')).toBeNull()
  })

  it('a suppressed promotion ends once even when the caller passes a new inline callback', () => {
    const end = vi.fn<() => void>()
    const props = { mode: 'promotion', reduceMotion: true } as const
    const { rerender } = render(badge({ ...props, onPromotionEnd: () => end() }))
    rerender(badge({ ...props, onPromotionEnd: () => end() }))
    rerender(badge({ ...props, onPromotionEnd: () => end() }))
    expect(end).toHaveBeenCalledTimes(1)
  })

  it('null art draws the empty socket, no finish and no fx', () => {
    const { container } = render(badge({ art: null, mode: 'idle' }))
    expect(container.querySelector('.ca-mat-socket')).toBeTruthy()
    expect(container.querySelector('.ca-mat-art')).toBeNull()
    expect(container.querySelector('.ca-mat-fx')).toBeNull()
  })

  it('emblem: a plate with the icon, aria-hidden; absent when undefined', () => {
    const { rerender } = render(badge({ emblem: 'glyph.sun' }))
    const plate = screen.getByTestId('material-emblem')
    expect(plate.dataset.emblem).toBe('glyph.sun')
    expect(plate.getAttribute('aria-hidden')).toBe('true')
    expect(plate.querySelector('svg')).toBeTruthy()
    expect(plate.hasAttribute('data-empty')).toBe(false)
    rerender(badge({ emblem: 'glyph.sun', art: null }))
    expect(screen.getByTestId('material-emblem').hasAttribute('data-empty')).toBe(true)
    rerender(badge())
    expect(screen.queryByTestId('material-emblem')).toBeNull()
  })

  it('has no axe violations', async () => {
    const { container } = render(badge({ emblem: 'ui.check' }))
    await expectNoAxeViolations(container)
  })
})
