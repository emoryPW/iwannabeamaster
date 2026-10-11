import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Chip } from './Chip'
import { EmptyState } from './EmptyState'
import { HatchedBar } from './HatchedBar'
import { ProgressBar } from './ProgressBar'

describe('UI-MTR-01 meter variants', () => {
  it('pips set data-variant and --pips; the fill width is exact', () => {
    render(<ProgressBar value={51.6} max={100} label="XP" variant="pips" segments={33} />)
    const bar = screen.getByRole('progressbar', { name: 'XP' })
    expect(bar).toHaveAttribute('data-variant', 'pips')
    expect(bar.style.getPropertyValue('--pips')).toBe('33')
    expect(bar).toHaveAttribute('aria-valuenow', '51.6')
    expect(bar).toHaveAttribute('aria-valuemax', '100')
    expect(screen.getByTestId('progress-fill').style.width).toBe('51.6%')
  })
  it('blocks set size and segments; a sliver keeps its exact width', () => {
    render(
      <ProgressBar value={2.7} max={100} label="Master" variant="blocks" size="L" segments={10} />
    )
    const bar = screen.getByRole('progressbar')
    expect(bar).toHaveAttribute('data-size', 'L')
    expect(bar.style.getPropertyValue('--segments')).toBe('10')
    expect(screen.getByTestId('progress-fill').style.width).toBe('2.7%')
  })
  it('strip and alloc only set attributes; bar keeps height and colour', () => {
    const { rerender } = render(<ProgressBar value={1} max={4} label="a" variant="strip" />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('data-variant', 'strip')
    rerender(<ProgressBar value={24} max={40} label="a" variant="alloc" segments={40} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('data-variant', 'alloc')
    rerender(<ProgressBar value={1} max={2} label="a" height={5} color="red" />)
    const bar = screen.getByRole('progressbar')
    expect(bar).not.toHaveAttribute('data-variant')
    expect(bar.style.height).toBe('5px')
    expect(screen.getByTestId('progress-fill').style.background).toBe('red')
  })
  it('a non-bar variant with color sets --meter-color, no inline background', () => {
    render(<ProgressBar value={1} max={2} label="a" variant="blocks" color="var(--lime)" />)
    const fill = screen.getByTestId('progress-fill')
    expect(fill.style.getPropertyValue('--meter-color')).toBe('var(--lime)')
    expect(fill.style.background).toBe('')
  })
  it('a plain bar sets no --pips and no size', () => {
    render(<ProgressBar value={1} max={2} label="a" segments={9} />)
    const bar = screen.getByRole('progressbar')
    expect(bar.style.getPropertyValue('--pips')).toBe('')
    expect(bar).not.toHaveAttribute('data-size')
  })
  it('HatchedBar carries data-ui for the skin', () => {
    render(<HatchedBar label="A" segments={[{ id: 'x', value: 1, label: 'X', hatched: true }]} />)
    expect(screen.getByRole('img')).toHaveAttribute('data-ui', 'hatched')
    expect(screen.getByTestId('bar-segment-x')).toHaveAttribute('data-hatched', 'true')
  })
})

describe('UI-MTR-01 EmptyState and Chip', () => {
  it('EmptyState keeps its DOM and draws an optional icon', () => {
    const { rerender } = render(<EmptyState testId="e" title="T" body="B" />)
    expect(screen.getByTestId('e')).toHaveAttribute('data-ui', 'empty')
    expect(screen.getByTestId('e').querySelector('[data-empty-icon]')).toBeNull()
    rerender(<EmptyState testId="e" title="T" icon="empty.map" />)
    expect(screen.getByTestId('e').querySelector('[data-empty-icon]')).not.toBeNull()
    expect(screen.getByText('T')).toBeInTheDocument()
  })
  it('Chip sets tone and shape and keeps the words', () => {
    render(
      <Chip tone="lime" shape="check" testId="c">
        Done
      </Chip>
    )
    const chip = screen.getByTestId('c')
    expect(chip).toHaveAttribute('data-ui', 'chip')
    expect(chip).toHaveAttribute('data-tone', 'lime')
    expect(chip.querySelector('[data-chip-shape="check"]')).toHaveAttribute('aria-hidden', 'true')
    expect(chip).toHaveTextContent('Done')
  })
})
