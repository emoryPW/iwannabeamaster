// The designer submission manifest schema and its example stay consistent with the approved art slots.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const dir = join(import.meta.dirname, '../../docs/design/art-v4')
const read = (p: string): unknown => JSON.parse(readFileSync(join(dir, p), 'utf8'))

interface Item {
  skin: string
  slot: string
  targetSize: { width: number; height: number }
  referenceOnly: boolean
  license: string
  file: string
}
const schema = read('studio/submission-manifest.schema.json') as {
  additionalProperties: boolean
  required: string[]
  $defs: {
    item: {
      required: string[]
      additionalProperties: boolean
      properties: Record<string, { enum?: string[]; pattern?: string }>
    }
  }
}
// A schema pattern the tests depend on: fail loudly if it is missing, never fall back to an empty pattern.
const patternOf = (key: 'slot' | 'file'): string => {
  const pattern = schema.$defs.item.properties[key]?.pattern
  if (pattern === undefined)
    throw new Error(`schema.$defs.item.properties.${key}.pattern is missing`)
  return pattern
}
const example = read('studio/submission-manifest.example.json') as { items: Item[] }
const slots = (
  read('art-slots.json') as {
    slots: Array<{ id: string; skin: string; width: number; height: number }>
  }
).slots

describe('submission manifest', () => {
  it('is closed and requires the safe fields', () => {
    expect(schema.additionalProperties).toBe(false)
    expect(schema.$defs.item.additionalProperties).toBe(false)
    expect(schema.$defs.item.required).toEqual(
      expect.arrayContaining(['skin', 'slot', 'targetSize', 'referenceOnly', 'license', 'file'])
    )
    expect(schema.$defs.item.properties.skin?.enum).not.toContain('pixel')
  })
  it('example items name real slots and keep their sizes', () => {
    const slotRe = new RegExp(patternOf('slot'))
    const fileRe = new RegExp(patternOf('file'))
    for (const it of example.items) {
      const slot = slots.find((s) => s.id === it.slot)
      expect(slot, it.slot).toBeDefined()
      expect(slot!.skin).toBe(it.skin)
      expect(slotRe.test(it.slot)).toBe(true)
      expect(fileRe.test(it.file)).toBe(true)
      expect(schema.$defs.item.properties.license?.enum).toContain(it.license)
      expect(it.targetSize).toEqual({ width: slot!.width, height: slot!.height })
    }
  })
  it('the file pattern refuses folders, dot-dot, SVG and HTML', () => {
    const re = new RegExp(patternOf('file'))
    for (const bad of [
      '../x.png',
      'a/b.png',
      'a b.png',
      'x.svg',
      'x.html',
      '.hidden.png',
      'x.png.svg'
    ])
      expect(re.test(bad), bad).toBe(false)
  })
})
