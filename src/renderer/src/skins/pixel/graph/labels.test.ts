// GRAPH node labels (G-01), moved here from visuals/graphModel.test.ts: they need the pixel metrics and no file
// outside the pixel skin may import skins/pixel/** (SKN-11b).
import { describe, expect, it } from 'vitest'
import { badgeBox, nodeLabel } from '@renderer/visuals/graphModel'
import { PIXEL_GRAPH_METRICS } from './metrics'

describe('GRAPH node labels (G-01)', () => {
  it('stacks the root title in two lines in integer-zoom skins and keeps children on one line', () => {
    const m = PIXEL_GRAPH_METRICS
    expect(nodeLabel(m, 'Artificial Intelligence', 0)).toEqual({
      lines: ['Artificial', 'Intelligence'],
      units: 0
    })
    expect(nodeLabel(m, 'Math', 0)).toEqual({ lines: ['Math'], units: 0 })
    const child = nodeLabel(m, 'Programming', 1)
    expect(child).toEqual({ lines: ['Programming'], units: 11 })
    expect(nodeLabel({ ...m, zoom: 'smooth' }, 'Artificial Intelligence', 0).lines).toHaveLength(1)
  })
  it('puts the +N badge past the whole label and on a whole art px', () => {
    const m = PIXEL_GRAPH_METRICS
    const { x } = badgeBox(m, 14, 11, '+20')
    expect(x).toBe(Math.round(14 + 8 + 11 * m.unitPx + 8))
    expect(x - 22).toBeGreaterThanOrEqual(11 * 3.8)
    expect(Number.isInteger(x)).toBe(true)
  })
})
