// R4x5: MosaicPainter repaints when a branch colour changes, and wires the tiled fill on real canvases.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { act, fireEvent, screen, within } from '@testing-library/react'
import { renderWithCore } from '@renderer/data/testing'
import { SkinProvider } from '../../SkinProvider'
import { part } from './MosaicPainter'

const Mosaic = part.component
const mk = (color: string): Parameters<typeof Mosaic>[0]['branches'] => [
  { id: 'a', title: 'Math', color, index: 0, hours: 2 }
]
const cells = [
  { branch: -1, fraction: 1 },
  { branch: 0, fraction: 1 },
  { branch: 0, fraction: 1 }
]

interface Stub {
  fills: string[]
  patterns: number
  restore: () => void
}
function stubCanvas(): Stub {
  const fills: string[] = []
  const st: Stub = { fills, patterns: 0, restore: () => undefined }
  const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      ({
        fillStyle: '' as unknown,
        fillRect(this: { fillStyle: unknown }) {
          fills.push(typeof this.fillStyle === 'string' ? this.fillStyle : 'pattern')
        },
        createPattern() {
          st.patterns++
          return {} as CanvasPattern
        }
      }) as unknown as CanvasRenderingContext2D
  )
  st.restore = () => spy.mockRestore()
  return st
}

function Harness(): React.JSX.Element {
  const [color, set] = useState('#e69f00')
  return (
    <SkinProvider skin="pixel">
      <button onClick={() => set('#56b4e9')}>blue</button>
      <button onClick={() => set('#e69f00')}>orange</button>
      <Mosaic cells={cells} branches={mk(color)} level={1} order="square" label="Hour mosaic" />
    </SkinProvider>
  )
}
const ui = (): React.JSX.Element => <Harness />

afterEach(() => vi.restoreAllMocks())

describe('R4x5 MosaicPainter', () => {
  it('renders the canvas label, legend and sr-only table rows', () => {
    renderWithCore(ui())
    expect(screen.getByRole('img', { name: 'Hour mosaic' })).toBeInTheDocument()
    expect(within(screen.getByTestId('fog-legend')).getByText('Math: 2 h')).toBeInTheDocument()
    const rows = within(screen.getByRole('table')).getAllByRole('row')
    expect(rows).toHaveLength(3)
  })

  it('repaints when a branch colour changes and not when props are equal', () => {
    const st = stubCanvas()
    renderWithCore(ui())
    const first = st.fills.length
    expect(first).toBeGreaterThan(0)
    expect(st.patterns).toBeGreaterThan(0)
    act(() => screen.getByText('orange').click())
    expect(st.fills.length).toBe(first)
    act(() => screen.getByText('blue').click())
    expect(st.fills.length).toBeGreaterThan(first)
    st.restore()
  })

  it('hovering a legend row redraws the map with that region outlined, leaving repaints it back', () => {
    const st = stubCanvas()
    renderWithCore(ui())
    const first = st.fills.length
    const row = within(screen.getByTestId('fog-legend')).getByText('Math: 2 h')
    fireEvent.mouseEnter(row)
    const hovered = st.fills.length - first
    expect(hovered).toBeGreaterThan(first)
    fireEvent.mouseLeave(row)
    expect(st.fills.length - first - hovered).toBe(first)
    st.restore()
  })

  it('legend rows take focus and highlight their region like hover does', () => {
    const st = stubCanvas()
    renderWithCore(ui())
    const first = st.fills.length
    const row = screen.getAllByTestId('fog-legend-item')[0]
    expect(row.tabIndex).toBe(0)
    act(() => row.focus())
    const focused = st.fills.length - first
    expect(focused).toBeGreaterThan(first)
    act(() => row.blur())
    expect(st.fills.length - first - focused).toBe(first)
    st.restore()
  })
})
