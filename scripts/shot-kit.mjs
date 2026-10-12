/* global document, window */
// Render a single exported React component to PNG with Playwright's Chromium.
// usage: node scripts/shot-kit.mjs <module> <export> [propsJson] [--m 1|2|3] [--scale 1|1.25|1.5|2] [--size WxH] [--lang en|zh-CN] [--name <name>]
//
// Loads the module with scripts/lib/load-ts.mjs, renders it with react-dom/server,
// wraps the markup in a page that links the repo's token, font and skin CSS (read from disk),
// and screenshots it with Playwright's Chromium (--allow-file-access-from-files for local fonts).
// Output: .shots/<id>/<name>.png where <id> comes from IWBAM_TASK and <name> from --name or <export>-m<m>-s<scale>.

import { chromium } from '@playwright/test'
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadTs } from './lib/load-ts.mjs'
import { root } from './lib/aliases.mjs'

const require = createRequire(import.meta.url)

// ---- Parse arguments ----
let modulePath = null
let exportName = null
let propsJson = '{}'
let m = 1
let scale = 1
let size = '640x400'
let lang = 'en'
let shotName = null

const argv = process.argv.slice(2)
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--m') {
    m = Number(argv[++i])
  } else if (argv[i] === '--scale') {
    scale = Number(argv[++i])
  } else if (argv[i] === '--size') {
    size = argv[++i]
  } else if (argv[i] === '--lang') {
    lang = argv[++i]
  } else if (argv[i] === '--name') {
    shotName = argv[++i]
  } else if (!modulePath) {
    modulePath = argv[i]
  } else if (exportName === null) {
    exportName = argv[i]
  } else {
    propsJson = argv[i]
  }
}

if (!modulePath || !exportName) {
  console.error(
    'usage: node scripts/shot-kit.mjs <module> <export> [propsJson] [--m 1|2|3] [--scale 1|1.25|1.5|2] [--size WxH] [--lang en|zh-CN] [--name <name>]'
  )
  process.exit(2)
}

const sizeMatch = /^(\d+)x(\d+)$/.exec(size)
if (!sizeMatch) {
  console.error(`Invalid --size: ${size}; use WxH like 640x400`)
  process.exit(2)
}

// Default name includes m and scale so each variant gets its own file.
const baseName = shotName || `${exportName}-m${m}-s${scale}`

const taskId = process.env.IWBAM_TASK || 'kit'
const shotDir = resolve(root, '.shots', taskId)
mkdirSync(shotDir, { recursive: true })

// ---- Load the module through Vite SSR ----
const mod = await loadTs(modulePath)
const Component = mod[exportName]
if (!Component) {
  console.error(`Export '${exportName}' not found in ${modulePath}`)
  console.error(`Available exports: ${Object.keys(mod).join(', ')}`)
  process.exit(2)
}

// React and ReactDOMServer are CJS; use createRequire so they share one instance.
const React = require('react')
const ReactDOMServer = require('react-dom/server')

const props = JSON.parse(propsJson)
const element = React.createElement(Component, props)
const markup = ReactDOMServer.renderToStaticMarkup(element)

// ---- Build CSS link tags using file:// URLs ----
function cssLink(relPath) {
  const abs = resolve(root, relPath)
  if (!existsSync(abs)) return `<!-- not found: ${relPath} -->`
  return `<link rel="stylesheet" href="${pathToFileURL(abs).href}">`
}

const cssLinks = [
  cssLink('src/renderer/src/styles/tokens.css'),
  cssLink('src/renderer/src/styles/base.css'),
  cssLink('src/renderer/src/skins/pixel/tokens.css'),
  cssLink('src/renderer/src/skins/pixel/fonts.css'),
  cssLink('src/renderer/src/skins/pixel/frames.css'),
  ...readdirSync(resolve(root, 'src/renderer/src/skins/pixel/css'))
    .filter((f) => f.endsWith('.css'))
    .sort()
    .map((f) => cssLink(`src/renderer/src/skins/pixel/css/${f}`))
].join('\n  ')

// ---- Build the HTML page ----
const uiScale = m / scale
const pxValue = `${2 * uiScale}px`

const html = `<!DOCTYPE html>
<html lang="${lang}" data-skin="pixel" data-theme="dark" data-tier="full"
      style="--px: ${pxValue}; --tpx: ${uiScale}px; --ui-scale: ${uiScale}; --target: max(calc(12 * ${pxValue}), 24px);">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=${sizeMatch[1]}, initial-scale=1">
  <style>
    body {
      margin: 0;
      padding: 16px;
      background: var(--paper);
      color: var(--ink);
      font-family: sans-serif;
      font-size: 12px;
    }
  </style>
  ${cssLinks}
</head>
<body>
  <div id="shot-root">${markup}</div>
  <script>
    document.fonts.ready.then(() => { window.__ready = true; });
  </script>
</body>
</html>`

const htmlPath = resolve(shotDir, `${baseName}.html`)
writeFileSync(htmlPath, html)

// ---- Screenshot with Playwright ----
const browser = await chromium.launch({
  args: ['--allow-file-access-from-files']
})
const page = await browser.newPage({
  viewport: {
    width: Number(sizeMatch[1]),
    height: Number(sizeMatch[2])
  },
  deviceScaleFactor: scale
})

const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text())
})

await page.goto(pathToFileURL(htmlPath).href, {
  waitUntil: 'networkidle'
})
await page.evaluate(() => document.fonts.ready)
await page
  .waitForFunction(() => window.__ready === undefined || window.__ready === true, null, {
    timeout: 5000
  })
  .catch(() => errors.push('window.__ready never became true'))
await page.waitForTimeout(250)

const pngPath = resolve(shotDir, `${baseName}.png`)
await page.screenshot({ path: pngPath, fullPage: true })
await browser.close()

console.log(
  `${pngPath}${errors.length ? `  [${errors.length} page errors: ${errors.join(' | ')}]` : ''}`
)
