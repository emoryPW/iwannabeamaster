// Budget (PLAN 10): a 500-node layout takes under 50 ms; asserted here with 5x slack.
import { describe, expect, it } from 'vitest'
import { layoutBonsai } from './bonsai'
import { layoutTree, type TreeNodeIn } from './treeLayout'

const BUDGET_MS = 50
const SLACK = 5

function nodes500(): TreeNodeIn[] {
  const out: TreeNodeIn[] = [
    { id: 'n0', parentId: null, title: 'root', targetMin: 600000, creditedMin: 1 }
  ]
  for (let i = 1; i < 500; i++) {
    out.push({
      id: `n${i}`,
      parentId: `n${Math.floor((i - 1) / 4)}`,
      title: `n${i}`,
      targetMin: 600,
      creditedMin: i % 600
    })
  }
  return out
}

describe('layout budget', () => {
  it('lays out 500 nodes within 50 ms (5x slack)', () => {
    const input = nodes500()
    layoutTree(input) // warm up
    const t0 = performance.now()
    const l = layoutTree(input)
    const ms = performance.now() - t0
    expect(l.nodes).toHaveLength(500)
    expect(ms).toBeLessThan(BUDGET_MS * SLACK)
  })

  it('lays out a full bonsai within 50 ms (5x slack)', () => {
    const t0 = performance.now()
    layoutBonsai({ seed: 'm', hours: 10000, branches: Array(8).fill(1), blossoms: 30 })
    expect(performance.now() - t0).toBeLessThan(BUDGET_MS * SLACK)
  })
})
