import { describe, expect, it } from 'vitest'
import {
  bringIntoView,
  buildModel,
  fitView,
  panBy,
  stepZoom,
  truncateTitle,
  zoomAt
} from './graphModel'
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

describe('GRF-02 integer zoom helpers', () => {
  it('stepZoom moves one integer step, clamps at 1 and 3 and snaps to whole units', () => {
    let v = { x: 0, y: 0, k: 1 }
    expect(stepZoom(v, -1, 10, 10, 2).k).toBe(1)
    v = stepZoom(v, 1, 11, 11, 2)
    expect(v).toEqual({ k: 2, x: -10, y: -10 })
    v = stepZoom(stepZoom(v, 1, 0, 0, 2), 1, 0, 0, 2)
    expect(v.k).toBe(3)
    expect(stepZoom({ x: 0, y: 0, k: 1.4 }, 1, 0, 0).k).toBe(2)
  })
  it('panBy and bringIntoView move in whole units', () => {
    expect(panBy({ x: 1, y: 1, k: 1 }, 3, 5, 2)).toEqual({ x: 4, y: 6, k: 1 })
    const vp = { w: 100, h: 100 }
    const v = { x: 0, y: 0, k: 1 }
    expect(bringIntoView(v, { x: 10, y: 10, w: 20, h: 20 }, vp, 2)).toEqual(v)
    expect(bringIntoView(v, { x: 80, y: 10, w: 40, h: 20 }, vp, 2).x).toBe(-140)
    expect(bringIntoView({ x: 0, y: 0, k: 1 }, { x: -10, y: 0, w: 5, h: 5 }, vp, 1).x).toBe(10)
    expect(bringIntoView(v, { x: 0, y: 0, w: 5, h: 5 }, { w: 0, h: 0 }).x).toBe(0)
  })
})
