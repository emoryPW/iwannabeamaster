// GRF-02, SKN-07c: the card-album graph metrics and pinned-card GraphNode inside the real TreeGraph.
import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { TreeGraph } from '../../../visuals'
import type { TreeNodeIn } from '../../../visuals/treeLayout'
import { baseParts } from '../../_fallback'
import { expectNoAxeViolations, renderWithCore } from '@renderer/data/testing'
import { SkinContext } from '../../context'
import type { SkinContextValue } from '../../types'
import { part } from '../parts/GraphNode'
import { CARD_ALBUM_GRAPH_METRICS as M, CARD_MAX, CARD_MIN, cardRadius } from './metrics'

const n = (id: string, parentId: string | null, title = id, creditedMin = 30): TreeNodeIn => ({
  id,
  parentId,
  title,
  targetMin: 60,
  creditedMin
})
const skin: SkinContextValue = {
  id: 'card-album',
  def: { id: 'card-album', paletteVars: [], parts: {}, graph: M },
  parts: { ...baseParts, GraphNode: part.component },
  version: 1
}
const ui = (nodes: TreeNodeIn[], focusId?: string): React.JSX.Element => (
  <SkinContext.Provider value={skin}>
    <TreeGraph nodes={nodes} label="Tree" describe={(q) => `node ${q.id}`} focusId={focusId} />
  </SkinContext.Provider>
)

describe('card-album graph', () => {
  it('metrics: smooth, a card never touches the next row', () => {
    expect(M.zoom).toBe('smooth')
    expect(2 * CARD_MAX).toBeLessThan(M.row)
    expect(cardRadius(0)).toBe(CARD_MIN)
    expect(cardRadius(60 * 10000)).toBe(CARD_MAX)
    expect(cardRadius(Number.NaN)).toBe(CARD_MIN)
    expect(cardRadius(600)).toBeGreaterThan(cardRadius(60))
  })
  it('draws a card, a fill sized by progress, a pin and a tag per node', () => {
    renderWithCore(ui([n('r', null, 'Root', 60), n('c', 'r', 'Child', 15)]))
    const nodes = screen.getAllByTestId('graph-node')
    expect(nodes).toHaveLength(2)
    const rings = screen.getAllByTestId('tree-ring')
    expect(rings.map((r) => r.getAttribute('data-progress'))).toEqual(['1.0000', '0.2500'])
    expect(nodes[0]?.querySelector('.cag-ribbon')).not.toBeNull()
    expect(nodes[1]?.querySelector('.cag-ribbon')).toBeNull()
    expect(nodes[0]?.querySelectorAll('.cag-pin')).toHaveLength(1)
    expect(nodes[0]?.querySelector('title')?.textContent).toBe('Root')
    expect(nodes[1]?.textContent).toContain('Child')
  })
  it('selected and focused states are drawn with a focus ring', () => {
    renderWithCore(ui([n('r', null), n('c', 'r')], 'c'))
    expect(document.querySelectorAll('.cag-card-on')).toHaveLength(1)
    expect(document.querySelectorAll('.cag-tag-on')).toHaveLength(1)
  })
  it('long titles are cut', () => {
    const kids = Array.from({ length: 3 }, (_, i) => n(`k${i}`, 'c', `leaf ${i}`))
    renderWithCore(
      ui([
        n('r', null),
        n('c', 'r', 'A very long goal title that must be cut to fit the tag'),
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
