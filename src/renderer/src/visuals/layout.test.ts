import { describe, expect, it } from 'vitest'
import { layoutTree, type TreeNodeIn } from './treeLayout'

const n = (id: string, parentId: string | null, t = 60, c = 30): TreeNodeIn => ({
  id,
  parentId,
  title: id,
  targetMin: t,
  creditedMin: c
})

describe('layoutTree', () => {
  it('places depth left to right with progress and links', () => {
    const l = layoutTree([
      n('r', null, 600, 600),
      n('a', 'r', 100, 25),
      n('b', 'r', 0, 5),
      n('a1', 'a', 10, 99)
    ])
    const by = Object.fromEntries(l.nodes.map((x) => [x.id, x]))
    expect(by.r?.depth).toBe(0)
    expect(by.a1?.x).toBeGreaterThan(by.a?.x ?? 0)
    expect(by.a?.progress).toBe(0.25)
    expect(by.b?.progress).toBe(0)
    expect(by.a1?.progress).toBe(1)
    expect(l.links).toHaveLength(3)
    expect(l.nodes.every((x) => x.y >= 0 && x.x >= 0)).toBe(true)
    expect(l.width).toBeGreaterThan(0)
  })

  it('handles empty input, several roots and cycles-by-orphans', () => {
    expect(layoutTree([]).nodes).toEqual([])
    const l = layoutTree([n('x', null), n('y', null), n('z', 'missing')])
    expect(l.nodes.map((q) => q.depth)).toEqual([0, 0, 0])
    expect(new Set(l.nodes.map((q) => q.y)).size).toBe(3)
  })
})
