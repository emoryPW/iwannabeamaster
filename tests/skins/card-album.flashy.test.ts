// Flashy rules of the card-album frame (SKINS.md section 11): static foil rim, transform-only sweep, no idle motion.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(
  join(process.cwd(), 'src/renderer/src/skins/card-album/css/flashy-frame.css'),
  'utf8'
)
const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')

describe('card-album flashy frame css', () => {
  it('styles only under html[data-flashy] (the stop rules for Reduce Motion and hidden excepted)', () => {
    const selectors = bare
      .split('{')
      .map((b) => b.split('}').pop() ?? '')
      .filter(
        (s) => s.includes("data-skin='card-album'") && !/data-reduce-motion|data-hidden/.test(s)
      )
    expect(selectors.length).toBeGreaterThan(0)
    for (const s of selectors) expect(s, s).toContain('[data-flashy]')
  })

  it('animates transform only, once, for at most one second', () => {
    const frames = /@keyframes\s+ca-sheen\s*\{([\s\S]*?\})\s*\}/.exec(bare)
    expect(frames).not.toBeNull()
    const props = [...(frames?.[1] ?? '').matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1])
    expect(props).toEqual(['transform'])
    expect(bare).toMatch(/animation:\s*ca-sheen 1s [a-z-]+ 1 forwards/)
    expect(bare).not.toMatch(/infinite/)
  })

  it('promotes a layer only while sweeping', () => {
    const rules = bare.split('}').filter((r) => r.includes('will-change'))
    expect(rules).toHaveLength(1)
    expect(rules[0]).toContain('[data-sheen]')
  })

  it('stops the sweep under Reduce Motion and while hidden, and never takes the pointer', () => {
    expect(bare).toMatch(
      /\[data-reduce-motion='on'\][^{]*\[data-sheen\]::after[^{]*\{[^}]*display:\s*none/
    )
    expect(bare).toMatch(/\[data-hidden\][^{]*\[data-sheen\]::after[^{]*\{[^}]*display:\s*none/)
    expect(bare).toMatch(/prefers-reduced-motion: reduce/)
    expect(bare.match(/pointer-events:\s*none/g)?.length).toBeGreaterThanOrEqual(1)
  })
})
