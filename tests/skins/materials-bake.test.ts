// MaterialBadge art bake: every pixel is a palette token, frame counts equal the prototype's,
// the last promotion frame is blank.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { MATERIAL_PALETTE, SPRITE_PALETTE } from '../../src/renderer/src/skins/_kit/palette'
import {
  MATERIAL_ART,
  MATERIAL_ART_IDS
} from '../../src/renderer/src/skins/pixel/sprites/materials/index.generated'

const DIR = join(process.cwd(), 'src/renderer/src/skins/pixel/sprites/materials')
const PREFIX: Record<string, string> = {
  silver: 'ag',
  gold: 'au',
  diamond: 'di',
  obsidian: 'ob',
  crystal: 'am',
  starlight: 'st',
  master: 'ms',
  grandmaster: 'gm',
  legend: 'lg',
  myth: 'my',
  eternal: 'et'
}
const LOOP = [16, 16, 8, 12, 12, 16, 16, 16, 12, 16, 20]
const PROMO = [12, 14, 16, 14, 18, 22, 24, 26, 26, 28, 30]

interface Img {
  w: number
  h: number
  rgba: number[][] // per pixel [r,g,b,a]
}

/** Decode the baker's 8-bit indexed, filter-0 PNGs. */
function decode(file: string): Img {
  const b = readFileSync(file)
  let pos = 8
  let w = 0
  let h = 0
  let plte = Buffer.alloc(0)
  let trns = Buffer.alloc(0)
  const idat: Buffer[] = []
  while (pos < b.length) {
    const len = b.readUInt32BE(pos)
    const type = b.toString('latin1', pos + 4, pos + 8)
    const data = b.subarray(pos + 8, pos + 8 + len)
    if (type === 'IHDR') {
      w = data.readUInt32BE(0)
      h = data.readUInt32BE(4)
      expect([data[8], data[9]]).toEqual([8, 3])
    } else if (type === 'PLTE') plte = data
    else if (type === 'tRNS') trns = data
    else if (type === 'IDAT') idat.push(data)
    pos += 12 + len
  }
  const raw = inflateSync(Buffer.concat(idat))
  const rgba: number[][] = []
  for (let y = 0; y < h; y++) {
    expect(raw[y * (w + 1)]).toBe(0)
    for (let x = 0; x < w; x++) {
      const i = raw[y * (w + 1) + 1 + x]
      rgba.push([plte[i * 3], plte[i * 3 + 1], plte[i * 3 + 2], i < trns.length ? trns[i] : 255])
    }
  }
  return { w, h, rgba }
}

const hex = (p: number[]): string =>
  '#' +
  p
    .slice(0, 3)
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()

describe('material art bake', () => {
  it('lists the 11 ids in ladder order', () => {
    expect([...MATERIAL_ART_IDS]).toEqual(Object.keys(PREFIX))
  })

  it.each(MATERIAL_ART_IDS.map((id, i) => [id, i] as const))(
    '%s: frame counts, token colours, blank last promotion frame',
    (id, i) => {
      const art = MATERIAL_ART[id]
      expect(art.loop.frames).toBe(LOOP[i])
      expect(art.promo.frames).toBe(PROMO[i])
      expect(art.loop.durMs).toBeGreaterThan(0)
      const own = Object.entries(MATERIAL_PALETTE)
        .filter(([k]) => k.startsWith(`${PREFIX[id]}-`))
        .map(([, v]) => v)
      const allowed = new Set([...own, ...Object.values(SPRITE_PALETTE), '#12131F'])
      for (const [name, frames] of [
        ['base', 1],
        ['loop', art.loop.frames],
        ['promo', art.promo.frames]
      ] as const) {
        const img = decode(join(DIR, id, `${name}.png`))
        expect([img.w, img.h]).toEqual([64 * frames, 64])
        for (const p of img.rgba) {
          if (p[3] === 0) continue
          expect(p[3]).toBe(255)
          expect(allowed.has(hex(p)), `${id}/${name} ${hex(p)}`).toBe(true)
        }
        if (name === 'promo') {
          const last = frames - 1
          let lit = 0
          for (let y = 0; y < 64; y++)
            for (let x = 0; x < 64; x++) if (img.rgba[y * img.w + last * 64 + x][3] !== 0) lit++
          expect(lit).toBe(0)
        }
      }
    }
  )
})
