import { describe, expect, it } from 'vitest'

// Offsets (Date.getTimezoneOffset, minutes, positive = behind UTC) of fixed instants per TZ.
const EXPECTED: Record<string, { winter: number; summer: number }> = {
  UTC: { winter: 0, summer: 0 },
  'Asia/Kolkata': { winter: -330, summer: -330 },
  'America/Los_Angeles': { winter: 480, summer: 420 },
  'Pacific/Auckland': { winter: -780, summer: -720 }
}

const tz = process.env.TZ ?? 'UTC'
const want = EXPECTED[tz]

describe('TZ mechanism', () => {
  // Skipped when the host exports a zone outside the four the tz runner uses (PLAN 12.0 rule 4).
  it.runIf(want !== undefined)('applies the TZ of the child environment', () => {
    expect(new Date(Date.UTC(2026, 0, 15, 12)).getTimezoneOffset()).toBe(want?.winter)
    expect(new Date(Date.UTC(2026, 6, 15, 12)).getTimezoneOffset()).toBe(want?.summer)
  })
})
