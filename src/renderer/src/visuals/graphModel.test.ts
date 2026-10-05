import { describe, expect, it } from 'vitest'
import { buildModel, fitView, truncateTitle, zoomAt } from './graphModel'
import type { TreeNodeIn } from './treeLayout'

const n = (id: string, parentId: string | null): TreeNodeIn => ({
  id,
  parentId,
  title: id,
  targetMin: 60,
  creditedMin: 0
})
// r > a > b > c > d, plus r > x
const chain = [n('r', null), n('a', 'r'), n('b', 'a'), n('c', 'b'), n('d', 'c'), n('x', 'r')]

describe('GRAPH model', () => {
  it('shows depth <= 2 by default and counts the hidden descendants', () => {
    const m = buildModel(chain, {})
    expect(m.order).toEqual(['r', 'a', 'b', 'x'])
    expect(m.hidden.get('b')).toBe(2)
    expect(m.hidden.get('r')).toBe(0)
    expect(m.visible.map((v) => v.id)).toEqual(['r', 'a', 'b', 'x'])
  })

  it('expands and collapses through overrides', () => {
    expect(buildModel(chain, { b: true }).order).toEqual(['r', 'a', 'b', 'c', 'x'])
    expect(buildModel(chain, { a: false }).order).toEqual(['r', 'a', 'x'])
    expect(buildModel(chain, { a: false }).hidden.get('a')).toBe(3)
  })

  it('reveals the focused node under a collapsed branch', () => {
    expect(buildModel(chain, {}, 'd').order).toEqual(['r', 'a', 'b', 'c', 'd', 'x'])
  })

  it('clamps the fit scale to [0.6, 1.25] and centres small trees', () => {
    expect(fitView({ width: 1000, height: 4000 }, { w: 800, h: 500 }).k).toBe(0.6)
    const small = fitView({ width: 100, height: 100 }, { w: 800, h: 500 })
    expect(small.k).toBe(1.25)
    expect(small.x).toBeCloseTo((800 - 125) / 2)
    const mid = fitView({ width: 1000, height: 400 }, { w: 800, h: 500 })
    expect(mid.k).toBeCloseTo(0.8)
    expect(fitView({ width: 1, height: 1 }, { w: 0, h: 0 })).toEqual({ x: 0, y: 0, k: 1 })
  })

  it('zooms around a point and truncates long titles', () => {
    const v = zoomAt({ x: 0, y: 0, k: 1 }, 2, 100, 50)
    expect(v).toEqual({ k: 2, x: -100, y: -50 })
    expect(truncateTitle('short', 20)).toEqual({ text: 'short', units: 5 })
    expect(truncateTitle('a very long goal title indeed', 10).text).toBe('a very lo…')
    expect(truncateTitle('人工智能与机器学习基础课程', 10).text).toBe('人工智能…')
  })
})
