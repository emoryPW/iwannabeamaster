import { describe, expect, it } from 'vitest'
import { digitIndex, rove } from './menuKeys'

describe('SHL-08 menu keys', () => {
  it('roves with wrap, Home and End', () => {
    expect(rove('ArrowDown', 0, 8)).toBe(1)
    expect(rove('ArrowDown', 7, 8)).toBe(0)
    expect(rove('ArrowUp', 0, 8)).toBe(7)
    expect(rove('ArrowRight', 2, 8)).toBe(3)
    expect(rove('ArrowLeft', 2, 8)).toBe(1)
    expect(rove('Home', 5, 8)).toBe(0)
    expect(rove('End', 2, 8)).toBe(7)
    expect(rove('x', 2, 8)).toBeNull()
    expect(rove('Home', 0, 0)).toBeNull()
  })
  it('maps digits 1 to 8 only', () => {
    expect(digitIndex('1', 8)).toBe(0)
    expect(digitIndex('8', 8)).toBe(7)
    expect(digitIndex('9', 8)).toBeNull()
    expect(digitIndex('0', 8)).toBeNull()
    expect(digitIndex('a', 8)).toBeNull()
  })
})
