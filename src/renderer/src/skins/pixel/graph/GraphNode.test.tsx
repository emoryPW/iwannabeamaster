// GRF-02, GRF-03, SKN-07c (GraphNode part): pixel graph metrics, rooms and integer zoom.
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { roomSide } from '@core/views/questLists'
import { TreeGraph } from '../../../visuals'
import type { TreeNodeIn } from '../../../visuals/treeLayout'
import { baseParts } from '../../_fallback'
import { expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import { SkinContext } from '../../context'
import { SkinProvider } from '../../SkinProvider'
import type { SkinContextValue } from '../../types'
import { part } from '../parts/GraphNode'
import { Room } from './Room'
import { PIXEL_GRAPH_METRICS as M } from './metrics'

const n = (id: string, parentId: string | null, title = id, creditedMin = 30): TreeNodeIn => ({
  id,
  parentId,
  title,
  targetMin: 60,
  creditedMin
})
const skin: SkinContextValue = {
  id: 'pixel',
  def: { id: 'pixel', paletteVars: [], parts: {}, graph: M },
  parts: { ...baseParts, GraphNode: part.component },
  version: 1
}
const ui = (nodes: TreeNodeIn[], focusId?: string): React.JSX.Element => (
  <SkinContext.Provider value={skin}>
    <TreeGraph nodes={nodes} label="Tree" describe={(q) => `node ${q.id}`} focusId={focusId} />
  </SkinContext.Provider>
)
const uiAt = (): React.JSX.Element => ui([n('r', null)])
const scale = (): number => {
  const m = /scale\(([\d.]+)\)/.exec(
    screen.getByRole('tree').querySelector('g')?.getAttribute('transform') ?? ''
  )
  return Number(m?.[1])
}

describe('pixel graph', () => {
  it('GRF-03 a room is as wide as roomSide, in every size', () => {
    for (const hours of [0, 1, 9, 16, 51.75, 273, 1e6]) {
      expect(M.radiusOf?.(hours * 60)).toBe(roomSide(hours * 3600) / 2)
    }
    const { container } = render(<Room side={roomSide(273 * 3600)} progress={0.5} selected />)
    expect(container.querySelector('[data-testid=graph-room]')?.getAttribute('data-side')).toBe(
      '28'
    )
    expect(screen.getByTestId('tree-ring').getAttribute('height')).toBe('13')
  })

  it('GRF-02 labels stay inside a 270 art px viewport and zoom is integer steps', () => {
    const spy = vi
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: 540, height: 360, left: 0, top: 0 } as DOMRect)
    const nodes = [n('r', null)]
    for (let i = 0; i < 3; i++) nodes.push(n(`c${i}`, 'r', 'Twenty one chars goal!'))
    render(ui(nodes))
    const tree = screen.getByRole('tree')
    const tx = Number(
      /translate\(([-\d.]+)/.exec(tree.querySelector('g')?.getAttribute('transform') ?? '')?.[1]
    )
    const deep = screen.getByRole('treeitem', { name: 'node c0' })
    const nx = Number(/translate\(([-\d.]+)/.exec(deep.getAttribute('transform') ?? '')?.[1])
    const k = scale()
    expect(k).toBe(2)
    expect(tx + k * (nx + 5 + 8 + M.labelUnits * M.unitPx)).toBeLessThanOrEqual(540)
    expect(screen.getAllByTestId('graph-room').length).toBe(4)
    const press = (key: string): void => {
      fireEvent.keyDown(screen.getByRole('treeitem', { name: 'node r' }), { key })
    }
    const seen: number[] = []
    for (const key of ['+', '+', '+', '-', '-', '-', '-', '+', '0']) {
      press(key)
      seen.push(scale() / 2)
    }
    expect(seen).toEqual([2, 3, 3, 2, 1, 1, 1, 2, 1])
    fireEvent.click(screen.getByTestId('graph-zoom-in'))
    expect(scale()).toBe(4)
    fireEvent.click(screen.getByTestId('graph-reset'))
    expect(scale()).toBe(2)
    spy.mockRestore()
  })

  it('Shift plus an arrow pans by 8 art px and the focused room scrolls into view', () => {
    const spy = vi
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: 200, height: 360, left: 0, top: 0 } as DOMRect)
    const nodes = [n('r', null), n('a', 'r', 'a'), n('b', 'a', 'b')]
    render(ui(nodes, 'b'))
    const tx = (): number =>
      Number(
        /translate\(([-\d.]+)/.exec(
          screen.getByRole('tree').querySelector('g')?.getAttribute('transform') ?? ''
        )?.[1]
      )
    expect(tx()).toBeLessThan(0)
    const x0 = tx()
    fireEvent.keyDown(screen.getByRole('treeitem', { name: 'node r' }), {
      key: 'ArrowRight',
      shiftKey: true
    })
    expect(tx()).toBe(x0 - 16)
    spy.mockRestore()
  })

  const rect = (w: number): { mockRestore: () => void } =>
    vi
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: w, height: 360, left: 0, top: 0 } as DOMRect)

  it('the unit follows --ui-scale (2 CSS px per art px at scale 1)', () => {
    const spy = rect(900)
    for (const [ui, k] of [
      ['0.8', 1.6],
      ['2', 4]
    ] as const) {
      document.documentElement.style.setProperty('--ui-scale', ui)
      const { unmount } = render(uiAt())
      expect(scale()).toBeCloseTo(k)
      unmount()
    }
    document.documentElement.style.removeProperty('--ui-scale')
    spy.mockRestore()
  })

  it('a drag pans in whole art px', () => {
    const spy = rect(900)
    render(ui([n('r', null), n('a', 'r')]))
    const tree = screen.getByRole('tree')
    const tx = (): number =>
      Number(
        /translate\(([-\d.]+)/.exec(tree.querySelector('g')?.getAttribute('transform') ?? '')?.[1]
      )
    const x0 = tx()
    fireEvent.pointerDown(tree, { pointerId: 1, clientX: 100, clientY: 100, buttons: 1 })
    fireEvent.pointerMove(tree, { pointerId: 1, clientX: 103, clientY: 100, buttons: 1 })
    expect(tx() % 2).toBe(0)
    expect(tx()).not.toBe(x0 - 1)
    spy.mockRestore()
  })

  it('wheel needs a notch, and the buttons come first as Zoom out, Zoom in, Reset with a 1x label', () => {
    const spy = rect(900)
    render(
      <SkinContext.Provider value={skin}>
        <TreeGraph
          nodes={[n('r', null)]}
          label="Tree"
          describe={(q) => q.id}
          zoomLabel={(l) => `${l}x`}
        />
      </SkinContext.Provider>
    )
    const ids = [...document.querySelectorAll('button')].map((b) => b.getAttribute('data-testid'))
    expect(ids).toEqual(['graph-zoom-out', 'graph-zoom-in', 'graph-reset'])
    const tree = screen.getByRole('tree')
    expect(screen.getByTestId('graph-zoom-label').textContent).toBe('1x')
    fireEvent.wheel(tree, { deltaY: -10 })
    fireEvent.wheel(tree, { deltaY: -10 })
    expect(screen.getByTestId('graph-zoom-label').textContent).toBe('1x')
    fireEvent.wheel(tree, { deltaY: -100 })
    expect(screen.getByTestId('graph-zoom-label').textContent).toBe('2x')
    spy.mockRestore()
  })

  it('GRF-02b a 3 level tree scrolls: the focused depth-2 room and label come fully into view', () => {
    const spy = rect(540)
    const nodes = [n('r', null), n('a', 'r'), n('b', 'a', 'Twenty one chars goal!')]
    render(ui(nodes, 'b'))
    const tx = Number(
      /translate\(([-\d.]+)/.exec(
        screen.getByRole('tree').querySelector('g')?.getAttribute('transform') ?? ''
      )?.[1]
    )
    const nx = Number(
      /translate\(([-\d.]+)/.exec(
        screen.getByRole('treeitem', { name: 'node b' }).getAttribute('transform') ?? ''
      )?.[1]
    )
    expect(tx).toBeLessThan(0)
    expect(tx + scale() * (nx + 5 + 8 + M.labelUnits * M.unitPx)).toBeLessThanOrEqual(540)
    spy.mockRestore()
  })

  it('SKN-07c renders through SkinProvider in the pixel skin and passes axe', async () => {
    const spy = rect(540)
    const { container } = renderWithCore(
      <SkinProvider skin="pixel">
        <TreeGraph
          nodes={[n('r', null), n('a', 'r')]}
          label="Tree"
          describe={(q) => `node ${q.id}`}
          focusId="a"
          metrics={M}
        />
      </SkinProvider>
    )
    expect(screen.getAllByTestId('graph-room').length).toBe(2)
    expect(screen.getAllByTestId('graph-node').length).toBe(2)
    await expectNoAxeViolations(container)
    spy.mockRestore()
  })
})
