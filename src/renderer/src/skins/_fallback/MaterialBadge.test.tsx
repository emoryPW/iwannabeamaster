import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { part } from './MaterialBadge'

describe('fallback MaterialBadge', () => {
  it('renders the label as text and no picture', () => {
    const C = part.component
    const { container } = render(
      <C art="myth" mode="idle" size="card" label="Myth" reduceMotion={false} quiet={false} />
    )
    expect(screen.getByText('Myth')).toBeTruthy()
    expect(container.querySelector('img')).toBeNull()
  })

  it('ignores the emblem', () => {
    const C = part.component
    const { container } = render(
      <C
        art="myth"
        mode="idle"
        size="card"
        label="Myth"
        emblem="glyph.sun"
        reduceMotion={false}
        quiet={false}
      />
    )
    expect(container.textContent).toBe('Myth')
    expect(container.querySelector('svg')).toBeNull()
  })
})
