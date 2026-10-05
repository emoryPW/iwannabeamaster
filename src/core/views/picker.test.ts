import { describe, expect, it } from 'vitest'
import { node } from '@shared/testing'
import { PICKER_RECENTS, nodePickerView } from './picker'
import { aiWorld } from './testkit'

const ids = (v: { items: { id: string }[] }): string[] => v.items.map((i) => i.id)

describe('PKR-01 nodePickerView', () => {
  const st = aiWorld({
    nodes: [
      node({ id: 'ml', parentId: 'm1', title: 'Machine learning', sortKey: 3000 }),
      node({ id: 'cjk', parentId: 'm1', title: '线性代数', sortKey: 4000 }),
      node({ id: 'cjk2', parentId: 'cjk', title: '矩阵', sortKey: 1000 }),
      node({ id: 'gone', parentId: 'm1', title: 'Gone', deletedAt: 9 }),
      node({ id: 'arch', parentId: 'm1', title: 'Archived topic', archivedAt: 9 }),
      node({ id: 'archkid', parentId: 'arch', title: 'Under archive' })
    ]
  })

  it('matches a substring of the full path, case-insensitively', () => {
    expect(ids(nodePickerView(st, 'ai > math > lin', []))).toEqual(['linalg'])
    const v = nodePickerView(st, 'MATH', [])
    expect(ids(v)).toEqual(['math', 'linalg'])
    expect(v.items[1]).toMatchObject({
      pathText: 'AI > Math > Linear algebra',
      path: ['AI', 'Math', 'Linear algebra'],
      title: 'Linear algebra',
      masteryId: 'm1',
      recent: false
    })
    expect(nodePickerView(st, '  nothing here ', []).items).toEqual([])
  })

  it('matches Latin and CJK queries', () => {
    expect(ids(nodePickerView(st, 'learn', []))).toEqual(['ml'])
    expect(ids(nodePickerView(st, '代数', []))).toEqual(['cjk', 'cjk2'])
    expect(ids(nodePickerView(st, '矩阵', []))).toEqual(['cjk2'])
    expect(ids(nodePickerView(st, 'ＡＩ', []))[0]).toBe('m1') // full-width Latin folds to ASCII
  })

  it('excludes archived (with their subtree) and deleted nodes', () => {
    const all = ids(nodePickerView(st, '', []))
    for (const x of ['gone', 'arch', 'archkid']) expect(all).not.toContain(x)
    expect(all).toContain('m1')
  })

  it('ranks title matches ahead of path-only matches, then tree order', () => {
    expect(ids(nodePickerView(st, 'math', [])).slice(0, 2)).toEqual(['math', 'linalg'])
    expect(ids(nodePickerView(st, 'linear', []))).toEqual(['linalg'])
    const exact = aiWorld({
      nodes: [node({ id: 'x', parentId: 'cs', title: 'Math', sortKey: 5000 })]
    })
    expect(ids(nodePickerView(exact, 'math', []))).toEqual(['math', 'x', 'linalg'])
  })

  it('puts up to five recents first, skipping unusable ones and duplicates', () => {
    const recents = ['gone', 'cs', 'cs', 'ml', 'ghost', 'linalg', 'math', 'cjk', 'cjk2']
    const v = nodePickerView(st, '', recents)
    expect(ids(v).slice(0, PICKER_RECENTS)).toEqual(['cs', 'ml', 'linalg', 'math', 'cjk'])
    expect(v.items.slice(0, 5).every((i) => i.recent)).toBe(true)
    expect(v.items.slice(5).some((i) => i.recent)).toBe(false)
    expect(new Set(ids(v)).size).toBe(ids(v).length)
  })

  it('applies the query to recents and the limit to the list', () => {
    expect(ids(nodePickerView(st, 'math', ['cs', 'linalg']))).toEqual(['linalg', 'math'])
    expect(nodePickerView(st, '', [], 2).items).toHaveLength(2)
    expect(nodePickerView(st, '', [], -1).items).toHaveLength(0)
  })
})
