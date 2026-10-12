// Counts the icon resources of a Windows executable (PE) without any tooling: walks the resource directory for
// RT_GROUP_ICON (14) and RT_ICON (3) entries. Used by pack-verify to assert that the packaged exe carries an icon.
const RT_ICON = 3
const RT_GROUP_ICON = 14

/** @param {Buffer} buf  @returns {{ groups: number, icons: number, sizes: number[] }} */
export function peIconCounts(buf) {
  const none = { groups: 0, icons: 0, sizes: [] }
  if (buf.length < 0x40 || buf.readUInt16LE(0) !== 0x5a4d) return none
  const pe = buf.readUInt32LE(0x3c)
  if (pe + 24 > buf.length || buf.readUInt32LE(pe) !== 0x00004550) return none
  const sections = buf.readUInt16LE(pe + 6)
  const optSize = buf.readUInt16LE(pe + 20)
  const opt = pe + 24
  const magic = buf.readUInt16LE(opt)
  const dirs = opt + (magic === 0x20b ? 112 : 96)
  const rsrcRva = buf.readUInt32LE(dirs + 2 * 8)
  if (rsrcRva === 0) return none
  const table = opt + optSize
  const toOffset = (rva) => {
    for (let i = 0; i < sections; i++) {
      const s = table + i * 40
      const va = buf.readUInt32LE(s + 12)
      const size = Math.max(buf.readUInt32LE(s + 8), buf.readUInt32LE(s + 16))
      if (rva >= va && rva < va + size) return rva - va + buf.readUInt32LE(s + 20)
    }
    return -1
  }
  const base = toOffset(rsrcRva)
  if (base < 0) return none
  const entries = (off) => {
    const n = buf.readUInt16LE(off + 12) + buf.readUInt16LE(off + 14)
    return Array.from({ length: n }, (_, i) => ({
      id: buf.readUInt32LE(off + 16 + i * 8),
      next: buf.readUInt32LE(off + 20 + i * 8)
    }))
  }
  const leaves = (next) => {
    if ((next & 0x80000000) === 0) return 1
    const sub = base + (next & 0x7fffffff)
    return entries(sub).reduce((sum, e) => sum + leaves(e.next), 0)
  }
  // GRPICONDIR (6 bytes) then 14-byte entries whose first byte is the width (0 means 256).
  const sizes = new Set()
  const readGroups = (next) => {
    if ((next & 0x80000000) !== 0) {
      for (const e of entries(base + (next & 0x7fffffff))) readGroups(e.next)
      return
    }
    const rva = buf.readUInt32LE(base + next)
    const at = toOffset(rva)
    if (at < 0 || at + 6 > buf.length) return
    const n = buf.readUInt16LE(at + 4)
    for (let i = 0; i < n && at + 6 + (i + 1) * 14 <= buf.length; i++) {
      sizes.add(buf[at + 6 + i * 14] || 256)
    }
  }
  const counts = { groups: 0, icons: 0, sizes: [] }
  for (const e of entries(base)) {
    if (e.id === RT_GROUP_ICON) {
      counts.groups = leaves(e.next)
      readGroups(e.next)
    }
    if (e.id === RT_ICON) counts.icons = leaves(e.next)
  }
  counts.sizes = [...sizes].sort((a, b) => a - b)
  return counts
}
