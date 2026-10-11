/* global console, process, document, getComputedStyle */
// Proves, in real Chromium, which selector forms let a later skin override the pixel token blocks (SKINS.md 5.2 item 3).
// The pixel palette sits in three unlayered blocks (:root, :root[data-theme='dark'], and :root:not([data-theme='light']) inside the
// dark media query). A skin form "wins" when the skin value shows up in every combination of system scheme, data-theme and source order.
// usage (repo root): node docs/design/pixel-quest/tools/cascade-check.mjs      exits 1 unless the prescribed form wins everywhere
import { chromium } from '@playwright/test'

const PIXEL = `
:root { --paper: #1A1C2C; color-scheme: dark; }
:root[data-theme='dark'] { --paper: #1A1C2C; }
@media (prefers-color-scheme: dark) { :root:not([data-theme='light']) { --paper: #1A1C2C; } }`
const SKIN = '#FF0000'
const FORMS = {
  'html[data-skin] (the first draft of the contract)': `html[data-skin='x'] { --paper: ${SKIN}; }`,
  ':root[data-skin] alone (a tie, order decides)': `:root[data-skin='x'] { --paper: ${SKIN}; }`,
  'layered html:root[data-skin]': `@layer skin { html:root[data-skin='x'] { --paper: ${SKIN}; } html:root[data-skin='x'][data-theme='dark'] { --paper: ${SKIN}; } }`,
  'html:root[data-skin] x3 (the prescribed form)': `html:root[data-skin='x'] { --paper: ${SKIN}; }
html:root[data-skin='x'][data-theme='dark'] { --paper: ${SKIN}; }
@media (prefers-color-scheme: dark) { html:root[data-skin='x']:not([data-theme='light']) { --paper: ${SKIN}; } }`
}

const browser = await chromium.launch()
const wins = Object.fromEntries(Object.keys(FORMS).map((k) => [k, 0]))
let cases = 0
for (const colorScheme of ['dark', 'light']) {
  for (const theme of ['dark', 'light', null]) {
    for (const skinFirst of [true, false]) {
      cases++
      for (const [name, css] of Object.entries(FORMS)) {
        const ctx = await browser.newContext({ colorScheme })
        const page = await ctx.newPage()
        const style = skinFirst ? css + PIXEL : PIXEL + css
        await page.setContent(
          `<!doctype html><html data-skin="x" ${theme ? `data-theme="${theme}"` : ''}><head><style>${style}</style></head><body>x</body></html>`
        )
        const v = await page.evaluate(() =>
          getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()
        )
        if (v === SKIN) wins[name]++
        await ctx.close()
      }
    }
  }
}
await browser.close()
for (const [name, n] of Object.entries(wins))
  console.log(`${String(n).padStart(2)} of ${cases} combinations: ${name}`)
process.exit(wins['html:root[data-skin] x3 (the prescribed form)'] === cases ? 0 : 1)
