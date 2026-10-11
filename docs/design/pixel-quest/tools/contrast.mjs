/* global console, process */
// WCAG 2.2 contrast ratios for the Pixel Quest HD palette (same formula as tests/a11y/tokens.contrast.test.ts).
// usage: node contrast.mjs            prints every table used in DESIGN-SYSTEM.md
//        node contrast.mjs '#FFA38A' '#29366F'   one pair
const lum = (hex) => {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
export const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
const f = (n) => n.toFixed(2)

if (process.argv.length >= 4) {
  console.log(f(ratio(process.argv[2], process.argv[3])))
  process.exit(0)
}

const P = {
  void: '#1A1C2C',
  navy: '#29366F',
  deep: '#12131F',
  blue: '#3B5DC9',
  blueHi: '#4262CF',
  blueLo: '#2B469C',
  silver: '#94B0C2',
  white: '#F4F4F4',
  yellow: '#FFCD75',
  cyan: '#73EFF7',
  lime: '#A7F070',
  green: '#38B764',
  orange: '#EF7D57',
  red: '#B13E53',
  plum: '#5D275D',
  slate: '#566C86',
  ink: '#333C57',
  salmon: '#FFA38A',
  coral: '#FF9E9E',
  rose: '#FF8FA3',
  yellowHi: '#FFEBB5'
}
const surfaces = {
  'paper (void)': P.void,
  'paper-raised (navy)': P.navy,
  'paper-sunken (deep)': P.deep
}
const row = (cells) => '| ' + cells.join(' | ') + ' |'
const table = (head, rows) => [row(head), row(head.map(() => '---')), ...rows.map(row)].join('\n')

console.log('## Gate tokens on the three surfaces (tokens.contrast.test.ts: text 4.5, parts 3)\n')
const gate = [
  ['ink', P.white, 4.5],
  ['ink-soft', P.silver, 4.5],
  ['accent', P.yellow, 4.5],
  ['danger', P.rose, 4.5],
  ['jade-ink', P.lime, 4.5],
  ['focus', P.cyan, 3],
  ['jade', P.green, 3],
  ['line-strong', P.silver, 3]
]
console.log(
  table(
    ['token', 'hex', 'need', ...Object.keys(surfaces)],
    gate.map(([n, h, need]) => [
      n,
      h,
      String(need),
      ...Object.values(surfaces).map((s) => {
        const r = ratio(h, s)
        return `${f(r)}${r >= need ? '' : ' FAIL'}`
      })
    ])
  )
)
console.log(
  '\naccent-ink on accent:',
  f(ratio(P.void, P.yellow)),
  '  line (decorative) on paper:',
  f(ratio(P.ink, P.void)),
  '(must be < 3)\n'
)

console.log('## Danger candidates (must be >= 4.5 on all three surfaces)\n')
console.log(
  table(
    ['hex', ...Object.keys(surfaces)],
    ['#FFA38A', '#FF9E9E', '#FF8FA3', '#FF8C7A', '#F28B82', '#EF7D57'].map((h) => [
      h,
      ...Object.values(surfaces).map((s) => {
        const r = ratio(h, s)
        return `${f(r)}${r >= 4.5 ? '' : ' FAIL'}`
      })
    ])
  )
)

console.log('\n## Text on fills\n')
const fills = [
  ['white on blue band (selected/hover row)', P.white, P.blue],
  ['white on blue-hi (hover button)', P.white, P.blueHi],
  ['white on blue-lo (pressed button)', P.white, P.blueLo],
  ['silver on blue band (NOT allowed)', P.silver, P.blue],
  ['void ink on yellow (primary button)', P.void, P.yellow],
  ['void ink on yellow-hi (primary hover)', P.void, P.yellowHi],
  ['void ink on lime (done/ON)', P.void, P.lime],
  ['void ink on green', P.void, P.green],
  ['white on green (NOT allowed)', P.white, P.green],
  ['void ink on cyan (link chip)', P.void, P.cyan],
  ['white on red (stamp)', P.white, P.red],
  ['white on plum', P.white, P.plum],
  ['yellow on void', P.yellow, P.void],
  ['cyan on navy', P.cyan, P.navy],
  ['orange on void (text only here)', P.orange, P.void],
  ['orange on navy (NOT allowed)', P.orange, P.navy],
  ['slate on void (disabled text, exempt)', P.slate, P.void],
  ['silver on ink-blue track', P.silver, P.ink],
  ['white on ink-blue track', P.white, P.ink],
  ['yellow on ink-blue track', P.yellow, P.ink]
]
console.log(
  table(
    ['pair', 'ratio'],
    fills.map(([n, a, b]) => [n, f(ratio(a, b))])
  )
)

console.log('\n## UI parts (3:1)\n')
const parts = [
  ['lit pip yellow vs unlit pip fill (ink-blue)', P.yellow, P.ink],
  ['unlit pip outline silver vs ink-blue', P.silver, P.ink],
  ['unlit pip fill ink-blue vs navy', P.ink, P.navy],
  ['unlit pip outline silver vs navy', P.silver, P.navy],
  ['window inner line silver vs navy', P.silver, P.navy],
  ['window outer line void vs navy', P.void, P.navy],
  ['focus cyan vs navy', P.cyan, P.navy],
  ['focus cyan vs void', P.cyan, P.void],
  ['focus cyan vs blue band', P.cyan, P.blue],
  ['focus cyan vs yellow button', P.cyan, P.yellow],
  ['focus gap void vs yellow button', P.void, P.yellow],
  ['Steam LED green vs void', P.green, P.void],
  ['Steam LED green vs navy', P.green, P.navy],
  ['input outline silver vs deep fill', P.silver, P.deep],
  ['switch ON lime vs navy', P.lime, P.navy],
  ['switch OFF slate vs navy', P.slate, P.navy],
  ['switch OFF outline silver vs navy', P.silver, P.navy],
  ['selected-row marker yellow vs blue band', P.yellow, P.blue],
  ['hand cursor white vs blue band', P.white, P.blue]
]
console.log(
  table(
    ['pair', 'ratio', '3:1'],
    parts.map(([n, a, b]) => {
      const r = ratio(a, b)
      return [n, f(r), r >= 3 ? 'ok' : 'FAIL']
    })
  )
)

console.log(
  '\n## Tier ramps (base tone vs void and navy; tier is also carried by frame shape and 1-4 corner pips)\n'
)
const ramps = {
  'T1 bronze': ['#FFB38A', '#EF7D57', '#B13E53', '#5D275D'],
  'T2 silver': ['#FFFFFF', '#D3E1EA', '#94B0C2', '#566C86'],
  'T3 gold': ['#FFEBB5', '#FFCD75', '#EF7D57', '#B13E53'],
  'T4 red-gold': ['#FFF6D8', '#FFD98A', '#FFB84D', '#B13E53']
}
console.log(
  table(
    [
      'tier',
      'highlight',
      'light',
      'base',
      'shade',
      'light vs void',
      'light vs navy',
      'base vs navy'
    ],
    Object.entries(ramps).map(([n, r]) => [
      n,
      ...r,
      f(ratio(r[1], P.void)),
      f(ratio(r[1], P.navy)),
      f(ratio(r[2], P.navy))
    ])
  )
)
console.log('\nramp step luminance order (must be strictly decreasing highlight to shade):')
for (const [n, r] of Object.entries(ramps))
  console.log(' ', n, r.map((h) => lum(h).toFixed(3)).join(' > '))
