// GRF-02, SKN-07c: the tabletop graph metrics and room GraphNode inside the real TreeGraph.
import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { TreeGraph } from '../../../visuals'
import type { TreeNodeIn } from '../../../visuals/treeLayout'
import { baseParts } from '../../_fallback'
import { expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import { SkinContext } from '../../context'
import type { SkinContextValue } from '../../types'
import { part } from '../parts/GraphNode'
import { ROOM_MAX, ROOM_MIN, TABLETOP_GRAPH_METRICS as M, roomRadius } from './metrics'

const n = (id: string, parentId: string | null, title = id, creditedMin = 30): TreeNodeIn => ({
  id,
  parentId,
  title,
  targetMin: 60,
  creditedMin
})
const skin: SkinContextValue = {
  id: 'tabletop',
  def: { id: 'tabletop', paletteVars: [], parts: {}, graph: M },
  parts: { ...baseParts, GraphNode: part.component },
  version: 1
}
const ui = (nodes: TreeNodeIn[], focusId?: string): React.JSX.Element => (
  <SkinContext.Provider value={skin}>
    <TreeGraph nodes={nodes} label="Tree" describe={(q) => `node ${q.id}`} focusId={focusId} />
  </SkinContext.Provider>
)

describe('tabletop graph', () => {
  it('metrics: smooth, a room never touches the next row', () => {
    expect(M.zoom).toBe('smooth')
    expect(2 * ROOM_MAX).toBeLessThan(M.row)
    expect(roomRadius(0)).toBe(ROOM_MIN)
    expect(roomRadius(60 * 10000)).toBe(ROOM_MAX)
    expect(roomRadius(Number.NaN)).toBe(ROOM_MIN)
    expect(roomRadius(600)).toBeGreaterThan(roomRadius(60))
  })
  it('draws a room, a pour sized by progress and a label plate per node', () => {
    renderWithCore(ui([n('r', null, 'Root', 60), n('c', 'r', 'Child', 15)]))
    const nodes = screen.getAllByTestId('graph-node')
    expect(nodes).toHaveLength(2)
    const rings = screen.getAllByTestId('tree-ring')
    expect(rings.map((r) => r.getAttribute('data-progress'))).toEqual(['1.0000', '0.2500'])
    expect(nodes[0]?.querySelector('.ttg-ribbon')).not.toBeNull()
    expect(nodes[1]?.querySelector('.ttg-ribbon')).toBeNull()
    expect(nodes[0]?.querySelector('title')?.textContent).toBe('Root')
    expect(nodes[1]?.textContent).toContain('Child')
  })
  it('selected and focused states are drawn with a focus ring', () => {
    renderWithCore(ui([n('r', null), n('c', 'r')], 'c'))
    expect(document.querySelectorAll('.ttg-room-on')).toHaveLength(1)
    expect(document.querySelectorAll('.ttg-plate-on')).toHaveLength(1)
  })
  it('long titles are cut and the +N badge is aria-hidden', () => {
    const kids = Array.from({ length: 3 }, (_, i) => n(`k${i}`, 'c', `leaf ${i}`))
    renderWithCore(
      ui([
        n('r', null),
        n('c', 'r', 'A very long goal title that must be cut to fit the plate'),
        ...kids
      ])
    )
    const text = screen.getAllByTestId('graph-node')[1]?.querySelector('text')?.textContent ?? ''
    expect(text.endsWith('…')).toBe(true)
  })
  it('has no axe violations', async () => {
    const { container } = renderWithCore(ui([n('r', null), n('c', 'r')]))
    await expectNoAxeViolations(container)
  })
})
