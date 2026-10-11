import { describe, expect, it } from 'vitest'
import {
  formatDateNumeric,
  formatHoursCeil,
  formatHoursFixed,
  formatHoursFloor,
  formatPercentSpaced,
  xpMinutes,
  type DurationUnits
} from './format'

const EN: DurationUnits = { h: 'h', min: 'min' }
const ZH: DurationUnits = { h: '小时', min: '分钟' }

describe('FMT-01 number formats', () => {
  it('formatHoursFixed: 982,920 s gives 273.0 h', () => {
    expect(formatHoursFixed('en', 982_920, EN)).toBe('273.0 h')
  })

  it('formatHoursFixed: respects digits parameter', () => {
    expect(formatHoursFixed('en', 982_920, EN, 2)).toBe('273.03 h')
    expect(formatHoursFixed('en', 3600, EN)).toBe('1.0 h')
    expect(formatHoursFixed('zh-CN', 982_920, ZH)).toBe('273.0 小时')
  })

  it('formatHoursFloor: 8.9833 h floors to 8.9 h', () => {
    const sec = 8.9833 * 3600 // 32339.88
    expect(formatHoursFloor('en', sec, EN)).toBe('8.9 h')
    expect(formatHoursFloor('zh-CN', sec, ZH)).toBe('8.9 小时')
  })

  it('formatHoursFloor: truncates, never rounds up', () => {
    expect(formatHoursFloor('en', 3599, EN)).toBe('0.9 h')
    expect(formatHoursFloor('en', 3600, EN)).toBe('1.0 h')
    expect(formatHoursFloor('en', 35999, EN)).toBe('9.9 h')
  })

  it('formatHoursCeil: 15.97 h ceils to 16 h', () => {
    expect(formatHoursCeil('en', 15.97 * 3600, EN)).toBe('16 h')
  })

  it('formatHoursCeil: 226.97 h ceils to 227 h', () => {
    expect(formatHoursCeil('en', 226.97 * 3600, EN)).toBe('227 h')
  })

  it('formatHoursCeil: 65.52 h ceils to 66 h', () => {
    expect(formatHoursCeil('en', 65.52 * 3600, EN)).toBe('66 h')
  })

  it('formatHoursCeil: 43.25 h at one decimal ceils to 43.3 h', () => {
    expect(formatHoursCeil('en', 43.25 * 3600, EN, 1)).toBe('43.3 h')
  })

  it('formatHoursCeil: exact integer stays', () => {
    expect(formatHoursCeil('en', 100 * 3600, EN)).toBe('100 h')
  })

  it('formatPercentSpaced: 0.5162 gives 51.6 %', () => {
    expect(formatPercentSpaced('en', 0.5162)).toBe('51.6 %')
  })

  it('formatPercentSpaced: other fractions', () => {
    expect(formatPercentSpaced('en', 0, 0)).toBe('0 %')
    expect(formatPercentSpaced('en', 1, 0)).toBe('100 %')
    expect(formatPercentSpaced('en', 0.0921, 1)).toBe('9.2 %')
    expect(formatPercentSpaced('zh-CN', 0.306, 1)).toBe('30.6 %')
  })

  it('xpMinutes: 61,320 s gives 1,022', () => {
    expect(xpMinutes(61_320)).toBe(1_022)
  })

  it('xpMinutes: floors', () => {
    expect(xpMinutes(59)).toBe(0)
    expect(xpMinutes(60)).toBe(1)
    expect(xpMinutes(119)).toBe(1)
    expect(xpMinutes(120)).toBe(2)
  })
})

describe('FMT-02 formatDateNumeric', () => {
  it('formats en as M/D/YYYY', () => {
    const at = Date.UTC(2026, 9, 5, 14, 20) // Oct 5 2026 14:20 UTC
    expect(formatDateNumeric('en', at, 0)).toBe('10/5/2026')
  })

  it('formats zh as YYYY/M/D', () => {
    const at = Date.UTC(2026, 9, 5, 14, 20)
    expect(formatDateNumeric('zh-CN', at, 0)).toBe('2026/10/5')
  })

  it('respects the injected zone', () => {
    // 2026-03-01 23:30 UTC, shifted +120 min = 2026-03-02 01:30
    const at = Date.UTC(2026, 2, 1, 23, 30)
    expect(formatDateNumeric('en', at, 0)).toBe('3/1/2026')
    expect(formatDateNumeric('en', at, 120)).toBe('3/2/2026')
  })

  it('handles negative offsets', () => {
    // 2026-01-01 02:00 UTC, shifted -180 min = 2025-12-31 23:00
    const at = Date.UTC(2026, 0, 1, 2, 0)
    expect(formatDateNumeric('en', at, -180)).toBe('12/31/2025')
    expect(formatDateNumeric('zh-CN', at, -180)).toBe('2025/12/31')
  })

  it('no leading zeros on month or day', () => {
    const at = Date.UTC(2026, 0, 5)
    expect(formatDateNumeric('en', at, 0)).toBe('1/5/2026')
    expect(formatDateNumeric('zh-CN', at, 0)).toBe('2026/1/5')
  })
})
