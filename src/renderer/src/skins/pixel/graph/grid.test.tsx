// GRF-04 (moved here from visuals/treeGraph.test.tsx so no file outside the pixel skin imports skins/pixel/**, SKN-11b):
// the graph buttons are shared pixel buttons, and pixel rooms and corridors sit on whole art pixels.
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TreeGraph } from '@renderer/visuals/TreeGraph'
import type { TreeNodeIn } from '@renderer/visuals/treeLayout'
import { PIXEL_GRAPH_METRICS } from './metrics'

const n = (id: string, parentId: string | null, title = id): TreeNodeIn => ({
  id,
  parentId,
  title,
  targetMin: 60,
  creditedMin: 30
})
const ui = (extra: Partial<React.ComponentProps<typeof TreeGraph>>): React.JSX.Element => (
  <TreeGraph
    nodes={[]}
    label="Tree"
    describe={(q) => `node ${q.id}`}
    toggleLabel={(q, c, e) => `${e ? 'hide' : 'show'} ${q.id} ${c}`}
    {...extra}
  />
)

describe('GRAPH pixel grid', () => {
  it('GRF-04 buttons are shared pixel buttons; pixel rooms and corridors sit on whole art pixels', () => {
    const tree = [n('r', null)]
    for (let i = 0; i < 2; i++) {
      tree.push(n(`c${i}`, 'r'))
      for (let j = 0; j < 3; j++) tree.push(n(`g${i}${j}`, `c${i}`))
    }
    tree.push(n('o', 'r'))
    render(ui({ nodes: tree, metrics: PIXEL_GRAPH_METRICS, openDepth: 3 }))
    for (const id of ['graph-zoom-out', 'graph-zoom-in', 'graph-reset'])
      expect(screen.getByTestId(id)).toHaveAttribute('data-ui', 'button')
    const items = screen.getAllByRole('treeitem')
    expect(items.length).toBe(tree.length)
    for (const it of items) {
      const c = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(it.getAttribute('transform') ?? '')
      expect(Number.isInteger(Number(c?.[1]))).toBe(true)
      expect(Number.isInteger(Number(c?.[2]))).toBe(true)
    }
    const paths = [...screen.getByRole('tree').querySelectorAll('path[d^="M"]')]
    const links = paths.filter((p) => /^M[-\d.]+ [-\d.]+H/.test(p.getAttribute('d') ?? ''))
    expect(links.length).toBe(tree.length - 1)
    for (const p of links)
      for (const v of (p.getAttribute('d') ?? '').match(/-?[\d.]+/g) ?? [])
        expect(Number.isInteger(Number(v))).toBe(true)
  })
})
