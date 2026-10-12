// Deterministic pixel-art canvas for the store art generator: an RGBA canvas, integer-scaled grid blits,
// a bitmap title font, and a PNG / ICO writer and a PNG reader. No antialiasing anywhere; every pixel is
// an integer multiple of an art pixel. Pure module (zlib is the only dependency).
import { deflateSync, inflateSync } from 'node:zlib'

/** '#RRGGBB' to [r, g, b]. */
export function rgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export class Canvas {
  constructor(w, h, fill = null) {
    this.w = w
    this.h = h
    this.px = new Uint8Array(w * h * 4)
    if (fill) this.rect(0, 0, w, h, fill)
  }

  /** Fill a rect with an [r,g,b] (opaque) or [r,g,b,a] colour, clipped to the canvas. */
  rect(x, y, w, h, c) {
    const x0 = Math.max(0, x)
    const y0 = Math.max(0, y)
    const x1 = Math.min(this.w, x + w)
    const y1 = Math.min(this.h, y + h)
    const a = c.length > 3 ? c[3] : 255
    for (let j = y0; j < y1; j++) {
      for (let i = x0; i < x1; i++) {
        const o = (j * this.w + i) * 4
        this.px[o] = c[0]
        this.px[o + 1] = c[1]
        this.px[o + 2] = c[2]
        this.px[o + 3] = a
      }
    }
  }

  /**
   * Draw a grid of letters at (x, y) with every cell `s` px square. `colorOf(letter)` returns an [r,g,b]
   * or undefined (skipped). `flip` mirrors horizontally.
   */
  grid(grid, x, y, s, colorOf, flip = false) {
    for (let j = 0; j < grid.length; j++) {
      const row = grid[j]
      let i = 0
      while (i < row.length) {
        const ch = flip ? row[row.length - 1 - i] : row[i]
        let e = i + 1
        while (e < row.length && (flip ? row[row.length - 1 - e] : row[e]) === ch) e++
        const c = ch === '.' ? undefined : colorOf(ch)
        if (c) this.rect(x + i * s, y + j * s, (e - i) * s, s, c)
        i = e
      }
    }
  }

  /** Integer-scaled copy of another canvas (nearest neighbour), alpha-blitted (opaque or fully transparent). */
  blit(src, x, y, s = 1) {
    for (let j = 0; j < src.h; j++) {
      for (let i = 0; i < src.w; i++) {
        const o = (j * src.w + i) * 4
        if (src.px[o + 3] === 0) continue
        this.rect(x + i * s, y + j * s, s, s, [
          src.px[o],
          src.px[o + 1],
          src.px[o + 2],
          src.px[o + 3]
        ])
      }
    }
  }

  /** Box-filter downscale by an integer factor (used only for checking and for the smallest icon sizes). */
  box(to) {
    const out = new Canvas(to, to)
    const f = this.w / to
    for (let j = 0; j < to; j++) {
      for (let i = 0; i < to; i++) {
        let r = 0
        let g = 0
        let b = 0
        let a = 0
        let n = 0
        for (let v = 0; v < f; v++)
          for (let u = 0; u < f; u++) {
            const o = ((Math.floor(j * f) + v) * this.w + Math.floor(i * f) + u) * 4
            const al = this.px[o + 3]
            r += this.px[o] * al
            g += this.px[o + 1] * al
            b += this.px[o + 2] * al
            a += al
            n++
          }
        const o = (j * to + i) * 4
        if (a > 0) {
          out.px[o] = Math.round(r / a)
          out.px[o + 1] = Math.round(g / a)
          out.px[o + 2] = Math.round(b / a)
        }
        out.px[o + 3] = Math.round(a / n)
      }
    }
    return out
  }

  /** Nearest-neighbour integer upscale into a new canvas. */
  scaled(s) {
    const out = new Canvas(this.w * s, this.h * s)
    out.blit(this, 0, 0, s)
    return out
  }
}

// ---- PNG ---------------------------------------------------------------------------------------

const CRC = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()
const crc32 = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const head = Buffer.alloc(8)
  head.writeUInt32BE(data.length, 0)
  head.write(type, 4, 'ascii')
  const tail = Buffer.alloc(4)
  tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0)
  return Buffer.concat([head, data, tail])
}

/** Encode a canvas as an 8-bit RGBA PNG (filter 0, so the pixel data is the same on every machine). */
export function encodePng(cv) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(cv.w, 0)
  ihdr.writeUInt32BE(cv.h, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  const raw = Buffer.alloc((cv.w * 4 + 1) * cv.h)
  for (let y = 0; y < cv.h; y++) {
    raw[y * (cv.w * 4 + 1)] = 0
    Buffer.from(cv.px.buffer, y * cv.w * 4, cv.w * 4).copy(raw, y * (cv.w * 4 + 1) + 1)
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ])
}

/** Decode an 8-bit RGB, RGBA or indexed (PLTE + optional tRNS) non-interlaced PNG into { w, h, px } (RGBA). */
export function decodePng(buf) {
  let p = 8
  let w = 0
  let h = 0
  let ct = 0
  const idat = []
  let plte = null
  let trns = null
  while (p < buf.length) {
    const len = buf.readUInt32BE(p)
    const type = buf.toString('ascii', p + 4, p + 8)
    const data = buf.subarray(p + 8, p + 8 + len)
    if (type === 'IHDR') {
      w = data.readUInt32BE(0)
      h = data.readUInt32BE(4)
      if (data[8] !== 8 || data[12] !== 0)
        throw new Error('unsupported PNG (need 8-bit, no interlace)')
      ct = data[9]
    } else if (type === 'IDAT') idat.push(data)
    else if (type === 'PLTE') plte = data
    else if (type === 'tRNS') trns = data
    p += 12 + len
  }
  if (ct !== 6 && ct !== 2 && ct !== 3) throw new Error(`unsupported PNG colour type ${ct}`)
  if (ct === 3 && !plte) throw new Error('indexed PNG without PLTE')
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 1
  const raw = inflateSync(Buffer.concat(idat))
  const stride = w * bpp
  const out = Buffer.alloc(w * h * bpp)
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x]
      const a = x >= bpp ? out[y * stride + x - bpp] : 0
      const b = y > 0 ? out[(y - 1) * stride + x] : 0
      const c = x >= bpp && y > 0 ? out[(y - 1) * stride + x - bpp] : 0
      let r
      if (f === 0) r = v
      else if (f === 1) r = v + a
      else if (f === 2) r = v + b
      else if (f === 3) r = v + ((a + b) >> 1)
      else {
        const pp = a + b - c
        const pa = Math.abs(pp - a)
        const pb = Math.abs(pp - b)
        const pc = Math.abs(pp - c)
        r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)
      }
      out[y * stride + x] = r & 255
    }
  }
  const px = new Uint8Array(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    if (ct === 3) {
      const k = out[i]
      px[i * 4] = plte[k * 3]
      px[i * 4 + 1] = plte[k * 3 + 1]
      px[i * 4 + 2] = plte[k * 3 + 2]
      px[i * 4 + 3] = trns && k < trns.length ? trns[k] : 255
      continue
    }
    px[i * 4] = out[i * bpp]
    px[i * 4 + 1] = out[i * bpp + 1]
    px[i * 4 + 2] = out[i * bpp + 2]
    px[i * 4 + 3] = bpp === 4 ? out[i * 4 + 3] : 255
  }
  return { w, h, px }
}

/** An ICO file holding one PNG image per canvas (256 is stored as 0 in the directory). */
export function encodeIco(canvases) {
  const pngs = canvases.map(encodePng)
  const head = Buffer.alloc(6 + 16 * pngs.length)
  head.writeUInt16LE(1, 2)
  head.writeUInt16LE(pngs.length, 4)
  let off = head.length
  pngs.forEach((png, i) => {
    const cv = canvases[i]
    const o = 6 + 16 * i
    head[o] = cv.w >= 256 ? 0 : cv.w
    head[o + 1] = cv.h >= 256 ? 0 : cv.h
    head.writeUInt16LE(1, o + 4)
    head.writeUInt16LE(32, o + 6)
    head.writeUInt32LE(png.length, o + 8)
    head.writeUInt32LE(off, o + 12)
    off += png.length
  })
  return Buffer.concat([head, ...pngs])
}

/** Decode an ICO of PNG images (as encodeIco writes) into [{ w, h, px }] in directory order. */
export function decodeIco(buf) {
  if (buf.readUInt16LE(0) !== 0 || buf.readUInt16LE(2) !== 1) throw new Error('not an ICO file')
  const n = buf.readUInt16LE(4)
  const images = []
  for (let i = 0; i < n; i++) {
    const o = 6 + 16 * i
    const len = buf.readUInt32LE(o + 8)
    const off = buf.readUInt32LE(o + 12)
    const img = decodePng(buf.subarray(off, off + len))
    if (img.w !== (buf[o] || 256) || img.h !== (buf[o + 1] || 256))
      throw new Error(`ICO entry ${i} directory size differs from its PNG`)
    images.push(img)
  }
  return images
}

// ---- title font --------------------------------------------------------------------------------

// A 5 x 7 capital font (3 wide for I): only the letters the title needs.
const FONT = {
  I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#']
}
export const TITLE_LINES = ['I WANNA BE', 'A MASTER']

/** Cell mask of a text line: { w, h, on(x, y) } in font units, letters 1 unit apart, words 4 units apart. */
export function textMask(text) {
  const cols = []
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === ' ') {
      cols.push(...Array(4).fill(null))
      continue
    }
    const g = FONT[ch]
    if (!g) throw new Error(`title font has no '${ch}'`)
    for (let x = 0; x < g[0].length; x++) cols.push(g.map((r) => r[x] === '#'))
    if (i < text.length - 1 && text[i + 1] !== ' ') cols.push(null)
  }
  return { w: cols.length, h: 7, on: (x, y) => !!cols[x] && cols[x][y] === true }
}

/**
 * Draw a title line: a gold ramp (rows top to bottom), a 1 unit outline, and a drop shadow 1 unit right/down.
 * (x, y) is the top left of the glyph cells; `u` is the unit in px. Returns the drawn width in px.
 */
export function drawText(cv, text, x, y, u, ramp) {
  const m = textMask(text)
  const rows = [ramp.h, ramp.l, ramp.l, ramp.l, ramp.b, ramp.b, ramp.s].map(rgb)
  const ink = rgb('#1A1C2C')
  const shadow = rgb('#5D275D')
  const get = (i, j) => i >= 0 && j >= 0 && i < m.w && j < 7 && m.on(i, j)
  const near = (i, j, dx, dy) => {
    for (let b = -1; b <= 1; b++)
      for (let a = -1; a <= 1; a++) if (get(i + a - dx, j + b - dy)) return true
    return false
  }
  for (let j = -2; j < 9; j++)
    for (let i = -2; i < m.w + 2; i++) {
      if (near(i, j, 1, 1) && !get(i, j) && !near(i, j, 0, 0))
        cv.rect(x + i * u, y + j * u, u, u, shadow)
    }
  for (let j = -1; j < 8; j++)
    for (let i = -1; i < m.w + 1; i++)
      if (!get(i, j) && near(i, j, 0, 0)) cv.rect(x + i * u, y + j * u, u, u, ink)
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < m.w; i++) if (get(i, j)) cv.rect(x + i * u, y + j * u, u, u, rows[j])
  return m.w * u
}

export const textWidth = (text) => textMask(text).w
