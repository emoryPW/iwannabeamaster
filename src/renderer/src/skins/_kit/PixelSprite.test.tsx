// SPR-02: PixelSprite markup (viewBox, crispEdges, labelled versus decorative, ramp).
import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { PixelSprite } from './PixelSprite'
import type { Grid } from './sprite'

const testGrid: Grid = ['WB', 'BW']

describe('SPR-02 PixelSprite markup', () => {
  it('has viewBox matching the grid size', () => {
    const { container } = render(<PixelSprite grid={testGrid} />)
    const svg = container.querySelector('svg')
    expect(svg).not.toBeNull()
    expect(svg!.getAttribute('viewBox')).toBe('0 0 2 2')
  })

  it('uses crispEdges shape-rendering', () => {
    const { container } = render(<PixelSprite grid={testGrid} />)
    const svg = container.querySelector('svg')
    expect(svg!.getAttribute('shape-rendering')).toBe('crispEdges')
  })

  it('has one path per palette letter', () => {
    const { container } = render(<PixelSprite grid={testGrid} />)
    const paths = container.querySelectorAll('path')
    expect(paths.length).toBe(2)
    const fills = Array.from(paths).map((p) => p.getAttribute('fill'))
    expect(fills).toContain('var(--pq-white)')
    expect(fills).toContain('var(--pq-blue)')
  })

  it('is decorative when no label', () => {
    const { container } = render(<PixelSprite grid={testGrid} />)
    const svg = container.querySelector('svg')
    expect(svg!.getAttribute('aria-hidden')).toBe('true')
    expect(svg!.getAttribute('role')).toBeNull()
    expect(container.querySelector('title')).toBeNull()
  })

  it('is labelled when label is given', () => {
    const { container } = render(<PixelSprite grid={testGrid} label="Test sprite" />)
    const svg = container.querySelector('svg')
    expect(svg!.getAttribute('role')).toBe('img')
    expect(svg!.getAttribute('aria-hidden')).toBeNull()
    const title = container.querySelector('title')
    expect(title).not.toBeNull()
    expect(title!.textContent).toBe('Test sprite')
  })

  it('renders nothing for an empty grid', () => {
    const { container } = render(<PixelSprite grid={[]} />)
    expect(container.querySelector('svg')).toBeNull()
  })

  it('sets width and height from grid size', () => {
    const { container } = render(<PixelSprite grid={testGrid} />)
    const svg = container.querySelector('svg')
    expect(svg!.style.width).toBe('calc(2 * var(--px))')
    expect(svg!.style.height).toBe('calc(2 * var(--px))')
  })

  it('SPR-02 ramp: grid with h emits path whose fill uses the ramp var', () => {
    const rampGrid: Grid = ['hb', 'ls']
    const { container } = render(<PixelSprite grid={rampGrid} ramp="t1" />)
    const paths = container.querySelectorAll('path')
    expect(paths.length).toBe(4)
    const fills = Array.from(paths).map((p) => p.getAttribute('fill'))
    expect(fills).toContain('var(--pq-t1-hi)')
    expect(fills).toContain('var(--pq-t1-lt)')
    expect(fills).toContain('var(--pq-t1-base)')
    expect(fills).toContain('var(--pq-t1-shade)')
  })

  it('ramp letters with ui ramp use --pq-ui-* vars', () => {
    const rampGrid: Grid = ['h.', '.l']
    const { container } = render(<PixelSprite grid={rampGrid} ramp="ui" />)
    const paths = container.querySelectorAll('path')
    const fills = Array.from(paths).map((p) => p.getAttribute('fill'))
    expect(fills).toContain('var(--pq-ui-hi)')
    expect(fills).toContain('var(--pq-ui-lt)')
  })

  it('ramp letters with done ramp use --pq-green-* vars', () => {
    const rampGrid: Grid = ['lb']
    const { container } = render(<PixelSprite grid={rampGrid} ramp="done" />)
    const paths = container.querySelectorAll('path')
    const fills = Array.from(paths).map((p) => p.getAttribute('fill'))
    expect(fills).toContain('var(--pq-green-lt)')
    expect(fills).toContain('var(--pq-green-base)')
  })

  it('throws on ramp letters without a ramp prop', () => {
    const rampGrid: Grid = ['hW']
    expect(() => render(<PixelSprite grid={rampGrid} />)).toThrow(/ramp/)
  })

  it('throws on unknown letters', () => {
    const badGrid: Grid = ['WX']
    expect(() => render(<PixelSprite grid={badGrid} />)).toThrow(/Unknown sprite letter/)
  })
})
