// Tests for level arithmetic (IMPLEMENTATION R1h: LVL-01 to LVL-06).
import { describe, expect, it } from 'vitest'
import {
  levelOfSec,
  levelProgress,
  pipLayout,
  practiceLevel,
  practiceRings,
  rankBand,
  ledgesToNextRank,
  squareCell,
  levelSquare
} from './levels'

// ---------------------------------------------------------------------------
// LVL-01: Boundaries L*L*3600 - 1 and L*L*3600 agree with integer guard
// ---------------------------------------------------------------------------

describe('LVL-01 level boundaries', () => {
  it.each(Array.from({ length: 200 }, (_, i) => i + 1))('boundary at L = %i', (L) => {
    const boundary = L * L * 3600
    expect(levelOfSec(boundary - 1)).toBe(L - 1)
    expect(levelOfSec(boundary)).toBe(L)
  })

  it('negative and NaN clamp to 0', () => {
    expect(levelOfSec(-1)).toBe(0)
    expect(levelOfSec(NaN)).toBe(0)
    expect(levelOfSec(0)).toBe(0)
  })

  it('edges: 3599, 3600, 10,000 h, 1e12 s', () => {
    expect(levelOfSec(3599)).toBe(0)
    expect(levelOfSec(3600)).toBe(1)
    expect(levelOfSec(10_000 * 3600)).toBe(100)
    expect(levelOfSec(10_000 * 3600 - 1)).toBe(99)
    expect(levelOfSec(1e12)).toBe(Math.floor(Math.sqrt(1e12 / 3600)))
  })

  it('integer correction steps down when the float sqrt rounds up to L', () => {
    // Smallest L (found by search) where the raw floor(sqrt) overshoots at L*L*3600 - 1.
    const L = 1_048_577
    const sec = L * L * 3600 - 1
    expect(Math.floor(Math.sqrt(sec / 3600))).toBe(L)
    expect(levelOfSec(sec)).toBe(L - 1)
    expect(levelOfSec(sec + 1)).toBe(L)
  })

  it('Infinity gives the level of the largest safe value and does not loop', () => {
    const L = levelOfSec(Infinity)
    expect(L).toBe(levelOfSec(Number.MAX_SAFE_INTEGER))
    expect(L).toBeGreaterThan(1_000_000)
    expect(levelOfSec(-Infinity)).toBe(0)
    expect(levelOfSec(1e300)).toBe(L)
  })
})

// ---------------------------------------------------------------------------
// LVL-02: Golden values
// ---------------------------------------------------------------------------

describe('LVL-02 golden values', () => {
  it('982,920 s gives Lv 16', () => {
    const lp = levelProgress(982_920)
    expect(lp.level).toBe(16)
    expect(lp.spanHours).toBe(33)
    expect(lp.startSec).toBe(921_600)
    expect(lp.nextSec).toBe(1_040_400)
    expect(lp.intoSec).toBe(61_320)
    expect(lp.litPips).toBe(17)
    expect(lp.partial).toBeCloseTo(0.033, 2)
    expect(lp.xpInto).toBe(1_022)
    expect(lp.xpSpan).toBe(1_980)
    expect(lp.remainingSec).toBe(57_480)
    expect(lp.remainingSec / 3600).toBeCloseTo(15.97, 1)
  })

  it('744,300 s gives Lv 14', () => {
    expect(levelProgress(744_300).level).toBe(14)
  })

  it('45,000 s gives Lv 3', () => {
    expect(levelProgress(45_000).level).toBe(3)
  })

  it('1,772,220 s gives Lv 22 (span 45, 8.283 h in, 36.72 h to Lv 23)', () => {
    const lp = levelProgress(1_772_220)
    expect(lp.level).toBe(22)
    expect(lp.spanHours).toBe(45)
    expect(lp.intoSec / 3600).toBeCloseTo(8.283, 2)
    expect(lp.remainingSec / 3600).toBeCloseTo(36.72, 1)
  })
})

// ---------------------------------------------------------------------------
// LVL-03: Properties
// ---------------------------------------------------------------------------

describe('LVL-03 properties', () => {
  it('level is monotone', () => {
    let prev = 0
    for (let sec = 0; sec <= 500_000; sec += 3600) {
      const l = levelOfSec(sec)
      expect(l).toBeGreaterThanOrEqual(prev)
      prev = l
    }
  })

  it('start <= sec < next', () => {
    const samples = [0, 3600, 100_000, 982_920, 1_772_220, 36_000_000]
    for (const sec of samples) {
      const lp = levelProgress(sec)
      expect(lp.startSec).toBeLessThanOrEqual(sec)
      expect(sec).toBeLessThan(lp.nextSec)
    }
  })

  it('practice level is at least the highest mastery level', () => {
    // With a single mastery: practiceLevel(sec) >= levelOfSec(sec)
    const samples = [0, 982_920, 744_300, 45_000, 1_772_220]
    for (const sec of samples) {
      expect(practiceLevel(sec)).toBeGreaterThanOrEqual(levelOfSec(sec))
    }
    // With two masteries summed:
    expect(practiceLevel(982_920 + 744_300)).toBeGreaterThanOrEqual(
      Math.max(levelOfSec(982_920), levelOfSec(744_300))
    )
  })
})

// ---------------------------------------------------------------------------
// LVL-04: Ledges for 982,920 s
// ---------------------------------------------------------------------------

describe('LVL-04 ledges', () => {
  it('AI ledges: +15.97, +35, +37, +39, +41, +43, +16', () => {
    const ledges = ledgesToNextRank(982_920)
    expect(ledges).toHaveLength(7)

    const hours = ledges.map((l) => l.hours)
    expect(hours[0]).toBeCloseTo(289 - 982_920 / 3600, 9)
    expect(hours[0]).toBeCloseTo(15.9667, 4)
    expect(hours.slice(1, 6)).toEqual([35, 37, 39, 41, 43])
    expect(hours[6]).toBe(16)

    const sum = hours.reduce((a, b) => a + b, 0)
    expect(sum).toBeCloseTo(500 - 982_920 / 3600, 9)
    expect(sum).toBeCloseTo(226.97, 1)
  })

  it('last ledge is the rank mark', () => {
    const ledges = ledgesToNextRank(982_920)
    expect(ledges[ledges.length - 1].isRank).toBe(true)
  })

  it('level squares have level numbers', () => {
    const ledges = ledgesToNextRank(982_920)
    expect(ledges[0].level).toBe(17)
    expect(ledges[1].level).toBe(18)
    expect(ledges[2].level).toBe(19)
    expect(ledges[3].level).toBe(20)
    expect(ledges[4].level).toBe(21)
    expect(ledges[5].level).toBe(22)
    // The rank mark at 500 h is not a perfect square
    expect(ledges[6].level).toBeNull()
  })

  it('count per rank band: 4, 5, 3, 6, 8, 10, 19, 21, 17, 9, 6', () => {
    const expected = [4, 5, 3, 6, 8, 10, 19, 21, 17, 9, 6]
    const THRESHOLDS = [0, 10, 50, 100, 250, 500, 1000, 2500, 5000, 7500, 9000, 10000]

    for (let band = 0; band < 11; band++) {
      const startSec = THRESHOLDS[band] * 3600
      const ledges = ledgesToNextRank(startSec)
      expect(ledges.length).toBe(expected[band])
    }
  })

  it('Master has no ledges', () => {
    expect(ledgesToNextRank(10_000 * 3600)).toEqual([])
    expect(ledgesToNextRank(50_000 * 3600)).toEqual([])
  })

  it('merges level square with rank mark when they coincide', () => {
    // Apprentice (100 h) = L=10 (10^2 = 100)
    // From the start of Learner (50 h)
    const ledges = ledgesToNextRank(50 * 3600)
    const last = ledges[ledges.length - 1]
    expect(last.isRank).toBe(true)
    expect(last.level).toBe(10) // merged

    // Specialist (2500 h) = L=50 (50^2 = 2500)
    const ledges2 = ledgesToNextRank(1000 * 3600)
    const last2 = ledges2[ledges2.length - 1]
    expect(last2.isRank).toBe(true)
    expect(last2.level).toBe(50) // merged

    // Master (10000 h) = L=100 (100^2 = 10000)
    const ledges3 = ledgesToNextRank(9000 * 3600)
    const last3 = ledges3[ledges3.length - 1]
    expect(last3.isRank).toBe(true)
    expect(last3.level).toBe(100) // merged
  })
})

// ---------------------------------------------------------------------------
// LVL-05: squareCell
// ---------------------------------------------------------------------------

describe('LVL-05 squareCell', () => {
  it('is injective on 0 to 9,999 and inside 100 x 100', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 10_000; i++) {
      const { x, y } = squareCell(i)
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThan(100)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThan(100)
      const key = `${x},${y}`
      expect(seen.has(key)).toBe(false)
      seen.add(key)
    }
  })

  it('273 cells are a 16 x 16 block plus 17', () => {
    // The first 256 cells should fill a 16 x 16 block
    const block = new Set<string>()
    for (let i = 0; i < 256; i++) {
      const { x, y } = squareCell(i)
      block.add(`${x},${y}`)
    }
    // Check that all (x, y) with 0 <= x < 16 and 0 <= y < 16 are present
    for (let x = 0; x < 16; x++) {
      for (let y = 0; y < 16; y++) {
        expect(block.has(`${x},${y}`)).toBe(true)
      }
    }

    // Cells 256 to 272 are the 17 cells of layer 16
    const layer = new Set<string>()
    for (let i = 256; i < 273; i++) {
      const { x, y } = squareCell(i)
      expect(Math.max(x, y)).toBe(16)
      expect(block.has(`${x},${y}`)).toBe(false)
      layer.add(`${x},${y}`)
    }
    expect(layer.size).toBe(17)
    // Cell 256 should be (16, 0)
    expect(squareCell(256)).toEqual({ x: 16, y: 0 })
    // Cell 272 should be (16, 16)
    expect(squareCell(272)).toEqual({ x: 16, y: 16 })
  })

  it('levelSquare returns level squared', () => {
    expect(levelSquare(0)).toBe(0)
    expect(levelSquare(1)).toBe(1)
    expect(levelSquare(16)).toBe(256)
    expect(levelSquare(100)).toBe(10_000)
  })
})

// ---------------------------------------------------------------------------
// LVL-06: pipLayout
// ---------------------------------------------------------------------------

describe('LVL-06 pipLayout', () => {
  it('Lv 16 at 36 gives 33 pips', () => {
    const { pips, hoursPerPip } = pipLayout(16, 36)
    expect(pips).toBe(33)
    expect(hoursPerPip).toBe(1)
  })

  it('Lv 19 at 40 gives 39', () => {
    const { pips, hoursPerPip } = pipLayout(19, 40)
    expect(pips).toBe(39)
    expect(hoursPerPip).toBe(1)
  })

  it('Lv 20 at 40 gives 21 pips of 2 h', () => {
    const { pips, hoursPerPip } = pipLayout(20, 40)
    expect(pips).toBe(21)
    expect(hoursPerPip).toBe(2)
  })

  it('Lv 100 at 40 gives 34 pips of 6 h', () => {
    const { pips, hoursPerPip } = pipLayout(100, 40)
    expect(pips).toBe(34)
    expect(hoursPerPip).toBe(6)
  })
})

// ---------------------------------------------------------------------------
// practiceLevel and practiceRings
// ---------------------------------------------------------------------------

describe('practiceLevel and practiceRings', () => {
  it('492.28 h gives Lv 22 with 2 rings', () => {
    const sec = 1_772_220 // ~492.28 h
    expect(practiceLevel(sec)).toBe(22)
    expect(practiceRings(22)).toBe(2)
  })

  it('zero gives Lv 0 with 0 rings', () => {
    expect(practiceLevel(0)).toBe(0)
    expect(practiceRings(0)).toBe(0)
  })
})

// ---------------------------------------------------------------------------
// rankBand
// ---------------------------------------------------------------------------

describe('rankBand', () => {
  it('AI band: Practitioner 250..500', () => {
    const band = rankBand(982_920)
    expect(band.index).toBe(4)
    expect(band.startHours).toBe(250)
    expect(band.nextHours).toBe(500)
    expect(band.intoSec).toBe(982_920 - 250 * 3600)
    expect(band.spanSec).toBe(900_000)
    expect(band.remainingSec).toBe(817_080)
    expect(band.fraction).toBeCloseTo(0.0921, 3)
  })

  it('Master has no next', () => {
    const band = rankBand(36_000_000) // 10,000 h
    expect(band.index).toBe(11)
    expect(band.nextHours).toBeNull()
    expect(band.fraction).toBe(1)
    expect(band.remainingSec).toBe(0)
  })
})
