/**
 * Art slot honesty: every slot in docs/design/art-v4/art-slots.json is either wired (exactly one `<ArtSlot id=...>` in
 * a skin's source, and that slot only ever replaces scenery) or reserved with a written reason. The manifest's own
 * `status`, `layer` and `reason` fields are what is checked against the source, not a second table kept here.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(__dirname, '../..')
const SKINS = join(ROOT, 'src/renderer/src/skins')
const manifest = JSON.parse(
  readFileSync(join(ROOT, 'docs/design/art-v4/art-slots.json'), 'utf8')
) as {
  slots: {
    id: string
    skin: string
    key: string
    status?: string
    layer?: string
    reason?: string
  }[]
}

function sources(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...sources(p))
    else if (/\.tsx$/.test(name) && !/\.test\./.test(name)) out.push(p)
  }
  return out
}

function wiredIds(): string[] {
  const ids: string[] = []
  for (const skin of readdirSync(SKINS)) {
    if (skin === 'pixel' || skin.startsWith('_')) continue
    const dir = join(SKINS, skin)
    if (!statSync(dir).isDirectory()) continue
    for (const f of sources(dir)) {
      const text = readFileSync(f, 'utf8')
      for (const m of text.matchAll(/<ArtSlot\s+id="([^"]+)"/g)) ids.push(m[1])
    }
  }
  return ids
}

describe('art slot wiring', () => {
  const all = manifest.slots.map((s) => s.id)
  const wired = wiredIds()

  it('every ArtSlot id in the source is a manifest id, used exactly once', () => {
    for (const id of wired) expect(all, id).toContain(id)
    expect(new Set(wired).size).toBe(wired.length)
  })
  it('every manifest slot has a status, the scenery layer and a reason, and id = skin.key', () => {
    for (const sl of manifest.slots) {
      expect(sl.id, sl.id).toBe(`${sl.skin}.${sl.key}`)
      expect(['wired', 'reserved'], sl.id).toContain(sl.status)
      expect(sl.layer, sl.id).toBe('scenery')
      expect((sl.reason ?? '').length, `${sl.id}: reason`).toBeGreaterThan(20)
    }
  })
  it('status wired <=> exactly one ArtSlot in that skin; reserved <=> none', () => {
    for (const sl of manifest.slots) {
      const count = wired.filter((id) => id === sl.id).length
      if (sl.status === 'wired') expect(count, `${sl.id}: wired has exactly one ArtSlot`).toBe(1)
      else expect(count, `${sl.id}: reserved has no ArtSlot`).toBe(0)
    }
    for (const id of wired)
      expect(manifest.slots.find((s) => s.id === id)?.status, id).toBe('wired')
  })
  it('the ArtSlot of a skin lives in that skin, and the claim count is honest (8 wired, 9 reserved)', () => {
    const bySkin = new Map<string, string[]>()
    for (const skin of readdirSync(SKINS)) {
      if (skin === 'pixel' || skin.startsWith('_') || !statSync(join(SKINS, skin)).isDirectory())
        continue
      for (const f of sources(join(SKINS, skin)))
        for (const m of readFileSync(f, 'utf8').matchAll(/<ArtSlot\s+id="([^"]+)"/g))
          bySkin.set(skin, [...(bySkin.get(skin) ?? []), m[1]])
    }
    for (const [skin, ids] of bySkin)
      for (const id of ids) expect(id.startsWith(`${skin}.`), id).toBe(true)
    expect(manifest.slots.filter((s) => s.status === 'wired')).toHaveLength(8)
    expect(manifest.slots.filter((s) => s.status === 'reserved')).toHaveLength(9)
  })
  it('the card-album portrait slot covers the backdrop only, the figure stays vector on top', () => {
    const src = readFileSync(join(SKINS, 'card-album/parts/MasteryPortrait.tsx'), 'utf8')
    const slot = /<ArtSlot[\s\S]*?\/>/.exec(src)?.[0] ?? ''
    expect(slot).toContain('AdventurerPrintBackdrop')
    expect(slot).not.toMatch(/AdventurerPrintFigure|AdventurerFigure|look=/)
    expect(src).toMatch(/<\/ArtSlot>|\/>\s*<AdventurerPrintFigure/)
  })
})
