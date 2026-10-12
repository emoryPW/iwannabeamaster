// QRW-04: startLevel.
import { describe, expect, it } from 'vitest'
import { startLevel, startRankName } from './startLevel'

describe('QRW-04 startLevel', () => {
  it('200 h is Lv 14 Apprentice', () => {
    const s = startLevel(200)
    expect(s.level).toBe(14)
    expect(startRankName(s, 'en')).toBe('Apprentice')
  })
  it('0 h and bad input are Lv 0, rank 0', () => {
    expect(startLevel(0)).toMatchObject({ level: 0, rank: 0 })
    expect(startLevel(Number.NaN)).toMatchObject({ level: 0, rank: 0 })
    expect(startLevel(-5).level).toBe(0)
  })
})
