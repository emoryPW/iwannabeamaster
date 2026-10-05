// npm run shot -- <route[?query]> <name> [--size WxH] [--lang en|zh-CN] [--theme light|dark]
// Isolated build, launch Electron through Playwright, wait for html[data-ready], write .shots/<task>/<name>.png.
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { _electron as electron } from '@playwright/test'
import { root } from './lib/aliases.mjs'
import { buildIso, removeIso } from './lib/build-iso.mjs'
import { electronBinary, scrubbedEnv, taskId } from './lib/electron-env.mjs'

const positional = []
const opts = { size: '1280x800', lang: undefined, theme: undefined }
const argv = process.argv.slice(2).filter((a) => a !== '--')
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (a === '--size' || a === '--lang' || a === '--theme') opts[a.slice(2)] = argv[++i]
  else positional.push(a)
}
const [route, name] = positional
const size = /^(\d+)x(\d+)$/.exec(opts.size ?? '')
if (!route || !name || !size) {
  console.error(
    'usage: npm run shot -- <route[?query]> <name> [--size WxH] [--lang en|zh-CN] [--theme light|dark]'
  )
  process.exit(2)
}
const width = Number(size[1])
const height = Number(size[2])
let hash = `#/${route.replace(/^[#/]+/, '')}`
// PLAN 4.7: the renderer reads lang= and theme= from the hash query.
for (const key of ['lang', 'theme']) {
  if (opts[key]) hash += `${hash.includes('?') ? '&' : '?'}${key}=${encodeURIComponent(opts[key])}`
}

let dir
let app
const userData = mkdtempSync(join(tmpdir(), 'iwbam-shot-'))
try {
  dir = await buildIso()
  const env = scrubbedEnv({
    IWBAM_USER_DATA: userData,
    IWBAM_STEAM: 'mock',
    IWBAM_START_HASH: hash
  })
  app = await electron.launch({ executablePath: electronBinary(), args: [dir], env, cwd: root })
  const page = await app.firstWindow()
  // Size the content area before the page is captured.
  const bw = await app.browserWindow(page)
  await bw.evaluate(
    (win, [w, h]) => {
      win.setMinimumSize(1, 1)
      win.setContentSize(w, h)
    },
    [width, height]
  )
  await page.setViewportSize({ width, height })
  if (opts.theme) await page.emulateMedia({ colorScheme: opts.theme })
  await page.waitForSelector('html[data-ready]', { timeout: 10_000, state: 'attached' })
  const out = join(root, '.shots', taskId(), `${name}.png`)
  mkdirSync(join(root, '.shots', taskId()), { recursive: true })
  await page.screenshot({ path: out, scale: 'css' })
  console.log(out)
} catch (err) {
  console.error(err instanceof Error ? err.message : err)
  process.exitCode = 1
} finally {
  await app?.close().catch(() => {})
  rmSync(userData, { recursive: true, force: true })
  if (dir) removeIso(dir)
}
