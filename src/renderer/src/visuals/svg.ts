// Tiny SVG string helpers shared by the builders.
export const num = (v: number): string => String(Math.round(v * 100) / 100)

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
export const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ESC[c] ?? c)

type Attrs = Record<string, string | number | undefined>

export function el(tag: string, attrs: Attrs, children = ''): string {
  let a = ''
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined) continue
    a += ` ${k}="${esc(typeof v === 'number' ? num(v) : v)}"`
  }
  return children ? `<${tag}${a}>${children}</${tag}>` : `<${tag}${a}/>`
}

export function svgRoot(viewBox: string, size: number, body: string, label?: string): string {
  return el(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox,
      width: size,
      height: size,
      role: label ? 'img' : undefined,
      'aria-label': label,
      'aria-hidden': label ? undefined : 'true'
    },
    body
  )
}

/** Deterministic hash of a string (FNV-1a, 32 bit). */
export function hash32(s: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** mulberry32 PRNG: returns a function giving floats in [0, 1). */
export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
