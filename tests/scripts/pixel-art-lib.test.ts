// ART-01: the ICO decoder reads back what encodeIco writes, and indexed PNGs expand to RGBA.
import { crc32, deflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { Canvas, decodeIco, decodePng, encodeIco } from '../../scripts/lib/pixel-art.mjs'

interface Img {
  w: number
  h: number
  px: Uint8Array
}

const make = (n: number): Img => {
  const cv = new Canvas(n, n) as Img
  for (let i = 0; i < n * n; i++) {
    cv.px[i * 4] = (i * 7) & 255
    cv.px[i * 4 + 1] = (i * 13 + n) & 255
    cv.px[i * 4 + 2] = i % 3 ? 200 : 10
    cv.px[i * 4 + 3] = i % 5 ? 255 : 0
  }
  return cv
}

const chunk = (type: string, data: Buffer): Buffer => {
  const head = Buffer.alloc(8)
  head.writeUInt32BE(data.length, 0)
  head.write(type, 4, 'latin1')
  const tail = Buffer.alloc(4)
  tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0)
  return Buffer.concat([head, data, tail])
}

describe('ART-01 pixel-art lib', () => {
  it('decodeIco round-trips sizes and pixels (256 stored as 0)', () => {
    const cvs = [16, 32, 256].map(make)
    const got = decodeIco(encodeIco(cvs)) as Img[]
    expect(got.map((g) => g.w)).toEqual([16, 32, 256])
    got.forEach((g, i) => {
      expect(g.h).toBe(cvs[i].h)
      expect(Buffer.from(g.px).equals(Buffer.from(cvs[i].px))).toBe(true)
    })
  })

  it('decodePng expands an indexed PNG with tRNS', () => {
    const ihdr = Buffer.alloc(13)
    ihdr.writeUInt32BE(2, 0)
    ihdr.writeUInt32BE(1, 4)
    ihdr[8] = 8
    ihdr[9] = 3
    const png = Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', ihdr),
      chunk('PLTE', Buffer.from([0, 0, 0, 1, 2, 3])),
      chunk('tRNS', Buffer.from([0])),
      chunk('IDAT', deflateSync(Buffer.from([0, 0, 1]), { level: 1 })),
      chunk('IEND', Buffer.alloc(0))
    ])
    expect(Array.from((decodePng(png) as Img).px)).toEqual([0, 0, 0, 0, 1, 2, 3, 255])
  })
})
