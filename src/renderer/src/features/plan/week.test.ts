// QRW-02: weekPins for a fixed week.
import { describe, expect, it } from 'vitest'
import type { PlanDayView, PlanRowView, PlanView } from '@shared/views'
import { weekPins } from './week'

const row = (id: string, status: 'done' | 'planned'): PlanRowView => ({
  id,
  nodeId: 'n',
  day: '2026-03-10',
  path: ['A'],
  startMin: null,
  plannedMin: 30,
  allocatedSec: 0,
  fraction: 0,
  met: false,
  checked: status === 'done',
  status,
  overlaps: [],
  nodeArchived: false,
  batchId: null,
  note: ''
})
const totals = {} as PlanDayView['totals']

describe('QRW-02 weekPins', () => {
  const plan: PlanView = {
    today: '2026-03-10',
    from: '2026-03-03',
    days: [
      {
        day: '2026-03-10',
        isToday: true,
        isPast: false,
        rows: [row('a', 'done'), row('b', 'planned')],
        totals
      },
      {
        day: '2026-03-15',
        isToday: false,
        isPast: false,
        rows: [row('c', 'planned')],
        totals
      }
    ]
  }
  it('lists Monday to Sunday of the anchor week', () => {
    const pins = weekPins(plan, '2026-03-12')
    expect(pins.map((p) => p.day)).toEqual([
      '2026-03-09',
      '2026-03-10',
      '2026-03-11',
      '2026-03-12',
      '2026-03-13',
      '2026-03-14',
      '2026-03-15'
    ])
    expect(pins.map((p) => p.weekday)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(pins[0]?.dom).toBe(9)
    expect(pins[1]?.isToday).toBe(true)
    expect(pins[1]?.shapes).toEqual([
      { id: 'a', status: 'done' },
      { id: 'b', status: 'planned' }
    ])
    expect(pins[0]?.shapes).toEqual([])
    expect(pins[6]?.shapes).toHaveLength(1)
  })

  const WEEK = [
    '2026-03-09',
    '2026-03-10',
    '2026-03-11',
    '2026-03-12',
    '2026-03-13',
    '2026-03-14',
    '2026-03-15'
  ]
  it('gives the same week for a Sunday and a Monday anchor', () => {
    const sun = weekPins(plan, '2026-03-15').map((p) => p.day)
    const mon = weekPins(plan, '2026-03-09').map((p) => p.day)
    expect(sun).toEqual(WEEK)
    expect(mon).toEqual(WEEK)
  })
  it('crosses a month boundary', () => {
    const pins = weekPins(plan, '2026-03-31')
    expect(pins.map((p) => p.dom)).toEqual([30, 31, 1, 2, 3, 4, 5])
    expect(pins[2]?.day).toBe('2026-04-01')
  })
})
