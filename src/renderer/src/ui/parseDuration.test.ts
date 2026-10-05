import { describe, expect, it } from 'vitest'
import { isComposing, normalizeNumeric } from './ime'
import { minutesToText, parseDuration } from './parseDuration'

describe('UI-DUR-01 parseDuration', () => {
  const cases: [string, 'h' | 'min', number | null, boolean?][] = [
    ['90', 'min', 90, false],
    ['90', 'h', 5400, false],
    ['1h30', 'min', 90, true],
    ['1h30m', 'min', 90, true],
    ['1 h 30 min', 'min', 90, true],
    ['1.5h', 'min', 90, true],
    ['1,000h', 'min', 60000, true],
    ['1,000', 'min', 1000, false],
    ['1.5小时', 'min', 90, true],
    ['90分钟', 'h', 90, true],
    ['1小时30分', 'min', 90, true],
    ['1小时30分钟', 'h', 90, true],
    ['１小时３０分', 'min', 90, true],
    ['１，０００ｈ', 'min', 60000, true],
    ['９０', 'min', 90, false],
    ['2hrs', 'min', 120, true],
    ['45 minutes', 'h', 45, true],
    ['1:30', 'min', 90, true],
    ['.5h', 'min', 30, true],
    ['', 'min', null],
    ['abc', 'min', null],
    ['1,5h', 'min', null],
    ['1,0000', 'min', null],
    ['1:75', 'min', null],
    ['h', 'min', null]
  ]
  for (const [text, unit, minutes, explicit] of cases) {
    it(`"${text}" in ${unit} mode`, () => {
      const parsed = parseDuration(text, unit)
      expect(parsed?.minutes ?? null).toBe(minutes)
      if (explicit !== undefined) expect(parsed?.explicitUnit).toBe(explicit)
    })
  }
  it('shows minutes as text in the chosen unit', () => {
    expect(minutesToText(null, 'h')).toBe('')
    expect(minutesToText(90, 'min')).toBe('90')
    expect(minutesToText(100, 'h')).toBe('1.67')
  })
})

describe('UI-IME-01 helpers', () => {
  it('detects composition by isComposing or keyCode 229', () => {
    expect(isComposing({ isComposing: true })).toBe(true)
    expect(isComposing({ nativeEvent: { isComposing: true } })).toBe(true)
    expect(isComposing({ keyCode: 229 })).toBe(true)
    expect(isComposing({ nativeEvent: { keyCode: 229 } })).toBe(true)
    expect(isComposing({ keyCode: 13 })).toBe(false)
    expect(isComposing({})).toBe(false)
  })
  it('normalises full-width numerals', () => {
    expect(normalizeNumeric(' １２３．５ ')).toBe('123.5')
  })
})
