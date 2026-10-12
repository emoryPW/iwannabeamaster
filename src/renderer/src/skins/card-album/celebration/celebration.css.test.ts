/* eslint-disable no-restricted-imports -- test reads sources from disk */
// S6: the celebration CSS runs every animation once or twice (never infinite) and pauses while hidden.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(resolve(__dirname, '../css/celebration.css'), 'utf8')
const read = (f: string): string => readFileSync(resolve(__dirname, f), 'utf8')

describe('card-album celebration CSS', () => {
  it('has no infinite animation', () => {
    expect(css).not.toMatch(/infinite/)
    for (const m of css.matchAll(/animation:\s*([^;]+);/g)) {
      if (m[1].startsWith('none')) continue
      expect(m[1]).toMatch(/\s[12]\s|\s[12]$/)
    }
  })
  it('pauses every animation under html[data-hidden] with !important', () => {
    expect(css).toMatch(
      /html\[data-hidden\] \.ca-anim,\s*html\[data-hidden\] \.ca-anim \* \{\s*animation-play-state: paused !important;/
    )
  })
  it('puts every animation under .ca-anim', () => {
    for (const m of css.matchAll(/([^{}]+)\{[^{}]*animation:/g)) {
      expect(m[1]).toContain('.ca-anim')
    }
  })
  it('animates transform and opacity only', () => {
    for (const m of css.matchAll(/@keyframes[^{]+\{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)) {
      for (const d of m[1].matchAll(/([a-z-]+)\s*:/g)) {
        expect(['transform', 'opacity']).toContain(d[1])
      }
    }
  })
  it('the stage and the light card never use a canvas', () => {
    for (const f of ['Stage.tsx', 'Card.tsx', 'Flecks.tsx', 'LightCard.tsx']) {
      expect(read(f)).not.toMatch(/<canvas/)
    }
  })
})
