import { describe, expect, it } from 'vitest'
import { glyphs } from './glyphs'
import { items } from './items'
import { misc } from './misc'
import { nav } from './nav'
import { regions } from './regions'

describe('icons.generated', () => {
  it('exports all five families as objects', () => {
    for (const f of [glyphs, items, misc, nav, regions]) expect(typeof f).toBe('object')
    for (const f of [glyphs, items, nav, regions]) expect(Object.keys(f).length).toBeGreaterThan(0)
  })
})
