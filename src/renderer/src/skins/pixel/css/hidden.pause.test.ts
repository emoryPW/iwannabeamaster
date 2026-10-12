/* eslint-disable no-restricted-imports -- test reads sources from disk */
// R8c 2: the hidden-window pause must outrank the `animation` shorthands of every .pq-anim user.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (f: string): string => readFileSync(resolve(__dirname, f), 'utf8')

describe('html[data-hidden] pauses every .pq-anim user', () => {
  const camp = read('camp.css')
  it('has an !important pause on .pq-anim and its descendants', () => {
    expect(camp).toMatch(
      /html\[data-hidden\] \.pq-anim,\s*html\[data-hidden\] \.pq-anim \* \{\s*animation-play-state: paused !important;/
    )
  })
  it('the flame has no CSS animation (a slow JS frame swap)', () => {
    expect(camp).not.toMatch(/animation:\s*pq-flame/)
  })
  it('flame, material and halo animations are all under a .pq-anim element', () => {
    const fire = readFileSync(resolve(__dirname, '../camp/Fire.tsx'), 'utf8')
    const mat = readFileSync(resolve(__dirname, '../parts/MaterialBadge.tsx'), 'utf8')
    const stage = readFileSync(resolve(__dirname, '../celebration/Stage.tsx'), 'utf8')
    expect(fire).toContain('pq-anim')
    expect(mat).toContain('pq-mat-fx pq-anim')
    expect(stage).toContain('pq-anim')
  })
})
