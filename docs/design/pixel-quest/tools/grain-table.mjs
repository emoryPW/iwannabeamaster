/* global console */
// Prints the grain-engine tables used in DESIGN-SYSTEM.md section 2:  m = clamp(round(S * R), 1, 4);  --ui-scale = m / R
//   R = display scale factor (window.devicePixelRatio with Electron zoom pinned to 1), S = UI scale preset.
//   m = device pixels per text pixel; art pixel = 2 m device pixels; CSS px per art pixel = 2 m / R.
//   fidelity e = m / (S * R): how big the pixel text is compared with what the OS (and the preset) asks for.
//   Below 0.9 Settings suggests Readable text (smooth sizing). Above 1.1 the text is larger than asked.
const PRESETS = [0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2]
const DPRS = [1, 1.25, 1.5, 1.75, 2, 3]
const tier = (S, R) => Math.max(1, Math.min(4, Math.round(S * R)))
const row = (c) => '| ' + c.join(' | ') + ' |'
const tierName = (w) => (w >= 576 ? 'Full' : w >= 440 ? 'Medium' : w >= 300 ? 'Compact' : 'Tight')

console.log('m for display scale R and preset S:\n')
console.log(row(['R \\ S', ...PRESETS.map((s) => `${Math.round(s * 100)}%`)]))
console.log(row(['---', ...PRESETS.map(() => '---')]))
for (const R of DPRS) console.log(row([`${R}`, ...PRESETS.map((S) => String(tier(S, R)))]))

console.log(
  '\nWhat the player gets at preset 100% (default window 1280 x 800, minimum window 960 x 640 CSS px):\n'
)
console.log(
  row([
    'R',
    'm',
    '--ui-scale',
    'art px = CSS px',
    'text vs OS ask (e)',
    '1280 x 800 window',
    '960 x 640 window',
    'note'
  ])
)
console.log(row(['---', '---', '---', '---', '---', '---', '---', '---']))
for (const R of [1, 1.25, 1.5, 1.75, 2, 2.5, 3]) {
  const S = 1
  const m = tier(S, R)
  const e = m / (S * R)
  const art = (w, h) => `${Math.floor((w * R) / (2 * m))} x ${Math.floor((h * R) / (2 * m))}`
  const a = Math.floor((1280 * R) / (2 * m))
  const b = Math.floor((960 * R) / (2 * m))
  const note =
    e < 0.9
      ? 'text small: Settings suggests Readable text'
      : e > 1.1
        ? 'text larger than asked, layout folds'
        : 'exact'
  console.log(
    row([
      String(R),
      String(m),
      (m / R).toFixed(3),
      ((2 * m) / R).toFixed(2),
      e.toFixed(2),
      `${art(1280, 800)} ${tierName(a)}`,
      `${art(960, 640)} ${tierName(b)}`,
      note
    ])
  )
}
console.log(
  '\nPreset 125% and 150% on the common Windows scales (what a player gets after raising "UI scale"):\n'
)
console.log(row(['R', 'S', 'm', 'e', '1280 x 800 window']))
console.log(row(['---', '---', '---', '---', '---']))
for (const R of [1, 1.25, 1.5]) {
  for (const S of [1.25, 1.5]) {
    const m = tier(S, R)
    const a = Math.floor((1280 * R) / (2 * m))
    console.log(
      row([
        String(R),
        `${S * 100}%`,
        String(m),
        (m / (S * R)).toFixed(2),
        `${a} art px wide ${tierName(a)}`
      ])
    )
  }
}
