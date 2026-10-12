/* global process, console, document, window */
// Render design-proposal mockups to PNG with Playwright's Chromium.
// usage: node docs/design/v2-proposals/tools/render.mjs <file.html> [more.html ...] [--size 1280x800] [--scale 1] [--full] [--out <file.png>]
// Each <name>.html is written next to itself as <name>.png. Waits for web fonts and an optional
// `window.__ready === true` flag (set it at the end of any script that draws after load).
import { chromium } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const files = []
let size = '1280x800'
let scale = 1
let full = false
let outOverride = null
const argv = process.argv.slice(2)
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--size') size = argv[++i]
  else if (argv[i] === '--scale') scale = Number(argv[++i])
  else if (argv[i] === '--full') full = true
  else if (argv[i] === '--out') outOverride = argv[++i]
  else files.push(argv[i])
}
const m = /^(\d+)x(\d+)$/.exec(size)
if (!files.length || !m) {
  console.error('usage: render.mjs <file.html>... [--size WxH] [--scale N]')
  process.exit(2)
}
// Local @font-face files referenced from file:// pages need this flag in Chromium.
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] })
const page = await browser.newPage({
  viewport: { width: Number(m[1]), height: Number(m[2]) },
  deviceScaleFactor: scale
})
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text())
})
for (const f of files) {
  const abs = resolve(f)
  errors.length = 0
  await page.goto(pathToFileURL(abs).href, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page
    .waitForFunction(() => window.__ready === undefined || window.__ready === true, null, { timeout: 5000 })
    .catch(() => errors.push('window.__ready never became true'))
  await page.waitForTimeout(250)
  const out = outOverride && files.length === 1 ? resolve(outOverride) : abs.replace(/\.html$/, '.png')
  await page.screenshot({ path: out, fullPage: full })
  console.log(`${out}${errors.length ? `  [${errors.length} page errors: ${errors.join(' | ')}]` : ''}`)
}
await browser.close()
