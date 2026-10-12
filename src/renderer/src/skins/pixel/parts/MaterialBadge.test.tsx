// MaterialBadge (pixel): classes per mode, motion suppression, the empty socket.
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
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

describe('pixel MaterialBadge', () => {
  it('static: the base image alone, named by the label', () => {
    const { container } = render(badge())
    expect(screen.getByRole('img', { name: 'Gold' })).toBeTruthy()
    expect(container.querySelectorAll('img.pq-mat-base')).toHaveLength(1)
    expect(container.querySelector('.pq-mat-fx')).toBeNull()
    expect(screen.getByTestId('material-badge').dataset.mode).toBe('static')
  })

  it('idle: the loop strip with its frame count', () => {
    const { container } = render(badge({ mode: 'idle' }))
    const fx = container.querySelector<HTMLElement>('.pq-mat-fx')
    expect(fx?.classList.contains('pq-mat-idle')).toBe(true)
    expect(fx?.style.getPropertyValue('--mat-n')).toBe('16')
    expect(fx?.getAttribute('aria-hidden')).toBe('true')
  })

  it('promotion: plays the promo strip and reports the end once', () => {
    const end = vi.fn()
    const { container } = render(badge({ mode: 'promotion', size: 'stage', onPromotionEnd: end }))
    const fx = container.querySelector<HTMLElement>('.pq-mat-fx')
    expect(fx?.classList.contains('pq-mat-promotion')).toBe(true)
    expect(fx?.style.getPropertyValue('--mat-n')).toBe('14')
    expect(screen.getByTestId('material-badge').dataset.size).toBe('stage')
    expect(end).not.toHaveBeenCalled()
    // jsdom lacks CSS animations, so React listens for the prefixed event name
    fireEvent(fx as HTMLElement, new Event('webkitAnimationEnd', { bubbles: true }))
    expect(end).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['reduceMotion', { reduceMotion: true }],
    ['quiet', { quiet: true }]
  ])('%s: no animation, a suppressed promotion ends at once', (_n, flags) => {
    const end = vi.fn()
    const { container } = render(badge({ mode: 'promotion', onPromotionEnd: end, ...flags }))
    expect(container.querySelector('.pq-mat-fx')).toBeNull()
    expect(screen.getByTestId('material-badge').dataset.mode).toBe('static')
    expect(end).toHaveBeenCalledTimes(1)
    const idle = render(badge({ mode: 'idle', ...flags }))
    expect(idle.container.querySelector('.pq-mat-fx')).toBeNull()
  })

  it('a suppressed promotion ends once even when the caller passes a new inline callback', () => {
    const end = vi.fn<() => void>()
    const props = { mode: 'promotion', reduceMotion: true } as const
    const { rerender } = render(badge({ ...props, onPromotionEnd: () => end() }))
    rerender(badge({ ...props, onPromotionEnd: () => end() }))
    rerender(badge({ ...props, onPromotionEnd: () => end() }))
    expect(end).toHaveBeenCalledTimes(1)
  })

  it('null art draws the empty socket and no image', () => {
    const { container } = render(badge({ art: null, mode: 'idle' }))
    expect(container.querySelector('.pq-mat-socket')).toBeTruthy()
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('.pq-mat-fx')).toBeNull()
  })

  it('emblem: a plate with the icon, aria-hidden, over the art; absent when undefined', () => {
    const { container, rerender } = render(badge({ emblem: 'glyph.sun' }))
    const plate = screen.getByTestId('material-emblem')
    expect(plate.dataset.emblem).toBe('glyph.sun')
    expect(plate.getAttribute('aria-hidden')).toBe('true')
    expect(plate.querySelector('svg')).toBeTruthy()
    expect(plate.hasAttribute('data-empty')).toBe(false)
    expect(container.querySelector('img.pq-mat-base')).toBeTruthy()
    rerender(badge({ emblem: 'glyph.sun', art: null }))
    expect(screen.getByTestId('material-emblem').hasAttribute('data-empty')).toBe(true)
    rerender(badge({ emblem: 'glyph.sun', reduceMotion: true }))
    expect(screen.getByTestId('material-emblem')).toBeTruthy()
    rerender(badge())
    expect(screen.queryByTestId('material-emblem')).toBeNull()
  })
})
