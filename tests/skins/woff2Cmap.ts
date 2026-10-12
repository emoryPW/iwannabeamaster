/**
 * Read the Unicode cmap of a WOFF2 file without any font dependency (node:zlib has brotli).
 * Used by the font coverage tests: a charset .txt guard file can drift from the font actually shipped, so the tests
 * assert the real cmap of every subset instead of (only) the guard file.
 * cmap is never WOFF2-transformed, so it can be sliced straight out of the decompressed table stream.
 */
import { readFileSync } from 'node:fs'
import { brotliDecompressSync } from 'node:zlib'

const KNOWN_TAGS = (
  'cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX ' +
  'vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat ' +
  'fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill'
)
  .match(/.{1,5}/g)!
  .map((t) => t.trim())

function base128(buf: Buffer, pos: { i: number }): number {
  let v = 0
  for (let n = 0; n < 5; n++) {
    const b = buf[pos.i++]
    v = v * 128 + (b & 0x7f)
    if (!(b & 0x80)) return v
  }
  throw new Error('bad UIntBase128')
}

export function woff2Cmap(path: string): Set<number> {
  const buf = readFileSync(path)
  if (buf.toString('latin1', 0, 4) !== 'wOF2') throw new Error(`${path}: not a WOFF2 file`)
  const numTables = buf.readUInt16BE(12)
  const compressedSize = buf.readUInt32BE(20)
  const pos = { i: 48 }
  const tables: { tag: string; length: number }[] = []
  for (let t = 0; t < numTables; t++) {
    const flags = buf[pos.i++]
    const idx = flags & 0x3f
    const tag = idx === 63 ? buf.toString('latin1', pos.i, (pos.i += 4)) : KNOWN_TAGS[idx]
    const version = flags >> 6
    const orig = base128(buf, pos)
    const transformed = tag === 'glyf' || tag === 'loca' ? version === 0 : version !== 0
    tables.push({ tag, length: transformed ? base128(buf, pos) : orig })
  }
  const data = brotliDecompressSync(buf.subarray(pos.i, pos.i + compressedSize))
  let off = 0
  for (const t of tables) {
    if (t.tag === 'cmap') return parseCmap(data.subarray(off, off + t.length))
    off += t.length
  }
  throw new Error(`${path}: no cmap table`)
}

function parseCmap(c: Buffer): Set<number> {
  const out = new Set<number>()
  const n = c.readUInt16BE(2)
  const seen = new Set<number>()
  for (let r = 0; r < n; r++) {
    const platform = c.readUInt16BE(4 + r * 8)
    const sub = c.readUInt32BE(8 + r * 8)
    if (platform !== 0 && platform !== 3) continue
    if (seen.has(sub)) continue
    seen.add(sub)
    const format = c.readUInt16BE(sub)
    if (format === 4) {
      const segX2 = c.readUInt16BE(sub + 6)
      const end = sub + 14
      const start = end + segX2 + 2
      const delta = start + segX2
      const range = delta + segX2
      for (let s = 0; s < segX2 / 2; s++) {
        const e = c.readUInt16BE(end + s * 2)
        const b = c.readUInt16BE(start + s * 2)
        const ro = c.readUInt16BE(range + s * 2)
        for (let cp = b; cp <= e && b !== 0xffff; cp++) {
          if (ro === 0) {
            if (((cp + c.readInt16BE(delta + s * 2)) & 0xffff) !== 0) out.add(cp)
          } else {
            const g = c.readUInt16BE(range + s * 2 + ro + (cp - b) * 2)
            if (g !== 0) out.add(cp)
          }
        }
      }
    } else if (format === 12) {
      const groups = c.readUInt32BE(sub + 12)
      for (let g = 0; g < groups; g++) {
        const b = c.readUInt32BE(sub + 16 + g * 12)
        const e = c.readUInt32BE(sub + 20 + g * 12)
        for (let cp = b; cp <= e; cp++) out.add(cp)
      }
    }
  }
  return out
}
