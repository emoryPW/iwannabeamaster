// The fallback MaterialBadge has no animation: a promotion is over at once, and exactly once (skins/types.ts).
import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { part } from './MaterialBadge'

const MaterialBadge = part.component

describe('fallback MaterialBadge onPromotionEnd', () => {
  it('is called once at once in promotion mode, also when the parent re-renders', () => {
    const end = vi.fn()
    const props = {
      art: 'gold',
      size: 'stage',
      label: 'Gold',
      onPromotionEnd: end,
      reduceMotion: false,
      quiet: false
    } as const
    const { rerender } = render(<MaterialBadge {...props} mode="promotion" />)
    expect(end).toHaveBeenCalledTimes(1)
    rerender(<MaterialBadge {...props} mode="promotion" onPromotionEnd={() => void end()} />)
    expect(end).toHaveBeenCalledTimes(1)
  })

  it('is not called in idle or static mode', () => {
    const end = vi.fn()
    const props = {
      art: 'gold',
      size: 'card',
      label: 'Gold',
      onPromotionEnd: end,
      reduceMotion: false,
      quiet: false
    } as const
    render(<MaterialBadge {...props} mode="idle" />)
    render(<MaterialBadge {...props} mode="static" />)
    expect(end).not.toHaveBeenCalled()
  })
})
