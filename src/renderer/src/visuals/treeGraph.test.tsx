import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TreeGraph } from './index'
import type { TreeNodeIn } from './treeLayout'
import { CLASSIC_GRAPH_METRICS } from './graphModel'

const n = (id: string, parentId: string | null, title = id): TreeNodeIn => ({
  id,
  parentId,
  title,
  targetMin: 60,
  creditedMin: 30
})
const nodes = [
  n('r', null),
  n('a', 'r'),
  n('b', 'a'),
  n('c', 'b'),
  n('d', 'c'),
  n('x', 'r', 'An extraordinarily long goal title that cannot fit')
]
const ui = (extra: Partial<React.ComponentProps<typeof TreeGraph>> = {}): React.JSX.Element => (
  <TreeGraph
    nodes={nodes}
    label="Tree"
    describe={(q) => `node ${q.id}`}
    toggleLabel={(q, c, e) => `${e ? 'hide' : 'show'} ${q.id} ${c}`}
    {...extra}
  />
)
const ids = (): string[] =>
  screen.getAllByRole('treeitem').map((e) => (e.getAttribute('aria-label') ?? '').slice(5))

describe('GRAPH tree graph', () => {
  it('starts with depth <= 2 and a +N badge on the collapsed node', () => {
    render(ui())
    expect(ids().sort()).toEqual(['a', 'b', 'r', 'x'])
    expect(screen.getByTestId('tree-more-b')).toHaveTextContent('+2')
    expect(screen.getByRole('treeitem', { name: 'node b' })).toHaveAttribute(
      'aria-expanded',
      'false'
    )
    expect(screen.getByRole('tree')).toHaveAttribute('aria-label', 'Tree')
  })

  it('expands on click and Enter or Space on the badge, collapses again, and remembers per session', () => {
    const onFocus = vi.fn()
    const { unmount } = render(ui({ sessionKey: 'm1', onFocusNode: onFocus }))
    fireEvent.click(screen.getByTestId('tree-more-b'))
    expect(ids()).toContain('c')
    expect(onFocus).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'hide b 0' }))
    expect(ids()).not.toContain('c')
    fireEvent.keyDown(screen.getByTestId('tree-more-b'), { key: 'Enter' })
    expect(ids()).toContain('c')
    unmount()
    render(ui({ sessionKey: 'm1' }))
    expect(ids()).toContain('c')
    fireEvent.keyDown(screen.getByRole('button', { name: 'hide b 0' }), { key: ' ' })
    expect(ids()).not.toContain('c')
  })

  it('truncates long labels, keeps the full title in a title element', () => {
    render(ui())
    const item = screen.getByRole('treeitem', { name: 'node x' })
    expect(item.querySelector('title')?.textContent).toBe(nodes[5]?.title)
    expect(item.querySelector('text')?.textContent).toMatch(/…$/)
  })

  it('moves between visible nodes with the arrow keys and expands with ArrowRight', () => {
    render(ui())
    const el = (id: string): HTMLElement => screen.getByRole('treeitem', { name: `node ${id}` })
    el('r').focus()
    fireEvent.keyDown(el('r'), { key: 'ArrowDown' })
    expect(el('a')).toHaveFocus()
    fireEvent.keyDown(el('a'), { key: 'ArrowDown' })
    expect(el('b')).toHaveFocus()
    fireEvent.keyDown(el('b'), { key: 'ArrowDown' })
    expect(el('x')).toHaveFocus()
    fireEvent.keyDown(el('x'), { key: 'ArrowUp' })
    expect(el('b')).toHaveFocus()
    fireEvent.keyDown(el('b'), { key: 'ArrowLeft' })
    expect(el('a')).toHaveFocus()
    fireEvent.keyDown(el('b'), { key: 'ArrowRight' })
    expect(ids()).toContain('c')
    fireEvent.keyDown(el('b'), { key: 'ArrowRight' })
    expect(el('c')).toHaveFocus()
    fireEvent.keyDown(el('c'), { key: 'End' })
    expect(el('x')).toHaveFocus()
    fireEvent.keyDown(el('x'), { key: 'Home' })
    expect(el('r')).toHaveFocus()
    expect(screen.getByTestId('tree-focus')).toBeInTheDocument()
  })

  it('Reset view returns to the fitted view', () => {
    render(ui())
    const tree = screen.getByRole('tree')
    const tf = (): string => tree.querySelector('g')?.getAttribute('transform') ?? ''
    const first = tf()
    fireEvent.pointerDown(tree, { clientX: 0, clientY: 0, buttons: 1 })
    fireEvent.pointerMove(tree, { clientX: 40, clientY: 20, buttons: 1 })
    fireEvent.pointerUp(tree)
    expect(tf()).not.toBe(first)
    fireEvent.click(screen.getByRole('button', { name: 'Reset view' }))
    expect(tf()).toBe(first)
  })

  it('steps zoom shows the label Zoom 1x then Zoom 2x in a control row outside the svg', () => {
    const metrics = { ...CLASSIC_GRAPH_METRICS, zoom: 'steps' as const }
    render(ui({ metrics, zoomLabel: (k) => `Zoom ${k}x` }))
    const label = screen.getByTestId('graph-zoom-label')
    expect(label).toHaveTextContent('Zoom 1x')
    expect(screen.getByRole('tree').contains(label)).toBe(false)
    expect(label.parentElement).not.toHaveClass('absolute')
    fireEvent.click(screen.getByTestId('graph-zoom-in'))
    expect(label).toHaveTextContent('Zoom 2x')
  })

  it('pinch with two pointers zooms', () => {
    render(ui())
    const tree = screen.getByRole('tree')
    const k = (): number =>
      Number(
        /scale\(([\d.]+)\)/.exec(tree.querySelector('g')?.getAttribute('transform') ?? '')?.[1]
      )
    const k0 = k()
    fireEvent.pointerDown(tree, { pointerId: 1, clientX: 100, clientY: 100, buttons: 1 })
    fireEvent.pointerDown(tree, { pointerId: 2, clientX: 200, clientY: 100, buttons: 1 })
    fireEvent.pointerMove(tree, { pointerId: 2, clientX: 210, clientY: 100, buttons: 1 })
    fireEvent.pointerMove(tree, { pointerId: 2, clientX: 300, clientY: 100, buttons: 1 })
    fireEvent.pointerUp(tree, { pointerId: 2 })
    fireEvent.pointerUp(tree, { pointerId: 1 })
    expect(k()).toBeGreaterThan(k0)
  })
  it('keeps the deepest labels inside the viewport of a shallow tree', () => {
    const spy = vi
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockReturnValue({ width: 656, height: 520, left: 0, top: 0 } as DOMRect)
    const shallow = [n('r', null)]
    for (let i = 0; i < 3; i++) {
      shallow.push(n(`c${i}`, 'r'))
      for (let j = 0; j < 3; j++) shallow.push(n(`g${i}${j}`, `c${i}`, 'Twenty one chars goal!'))
    }
    render(ui({ nodes: shallow }))
    const tree = screen.getByRole('tree')
    const m = /translate\(([-\d.]+) [-\d.]+\) scale\(([\d.]+)\)/.exec(
      tree.querySelector('g')?.getAttribute('transform') ?? ''
    )
    const tx = Number(m?.[1])
    const k = Number(m?.[2])
    const deep = screen.getByRole('treeitem', { name: 'node g00' })
    const nx = Number(/translate\(([-\d.]+)/.exec(deep.getAttribute('transform') ?? '')?.[1])
    expect(tx + k * (nx + 20 + 21 * 11.5)).toBeLessThanOrEqual(656)
    spy.mockRestore()
  })

  it('keeps focus on the treeitem when the badge is pressed', () => {
    render(ui())
    expect(fireEvent.pointerDown(screen.getByTestId('tree-more-b'))).toBe(false)
  })
})
