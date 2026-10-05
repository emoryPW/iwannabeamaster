// Stroke digits for medals: a seven-segment font on a 1 x 2 grid, so no font is needed to render them.
const SEG: Record<string, readonly [number, number, number, number]> = {
  a: [0, 0, 1, 0],
  b: [1, 0, 1, 1],
  c: [1, 1, 1, 2],
  d: [0, 2, 1, 2],
  e: [0, 1, 0, 2],
  f: [0, 0, 0, 1],
  g: [0, 1, 1, 1]
}
const DIGIT: Record<string, string> = {
  '0': 'abcdef',
  '1': 'bc',
  '2': 'abged',
  '3': 'abgcd',
  '4': 'fgbc',
  '5': 'afgcd',
  '6': 'afgedc',
  '7': 'abc',
  '8': 'abcdefg',
  '9': 'abcdfg'
}

export const MAX_DIGITS = 5

/** Path data for up to five digits, centred on (cx, cy) with total width <= maxW and height h. Non-digits are dropped. */
export function digitsPath(text: string, cx: number, cy: number, maxW: number, h: number): string {
  const chars = [...text].filter((c) => DIGIT[c] !== undefined).slice(0, MAX_DIGITS)
  const n = chars.length
  if (n === 0) return ''
  const cw = Math.min(h * 0.55, maxW / (n * 1.5 - 0.5))
  const gap = cw * 0.5
  const total = n * cw + (n - 1) * gap
  const x0 = cx - total / 2
  const y0 = cy - h / 2
  const r = (v: number): number => Math.round(v * 100) / 100
  let d = ''
  chars.forEach((ch, i) => {
    const ox = x0 + i * (cw + gap)
    for (const s of DIGIT[ch] ?? '') {
      const [x1, y1, x2, y2] = SEG[s] ?? [0, 0, 0, 0]
      d += `M${r(ox + x1 * cw)} ${r(y0 + (y1 * h) / 2)}L${r(ox + x2 * cw)} ${r(y0 + (y2 * h) / 2)}`
    }
  })
  return d
}
