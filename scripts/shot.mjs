// npm run shot -- <route[?query]> <name> [--size WxH] [--lang en|zh-CN] [--theme light|dark]
//   [--skin <id>] [--grain 1|2|3] [--readable] [--now <ISO>] [--tz <minutes>]
//   [--results always|events|never] [--dpr 1|1.25|1.5|2]
//   [--click <selector>] [--fill <selector>=<text>] [--press <key>] [--wait <ms>]
// Isolated build, launch Electron through Playwright, wait for html[data-ready],
// execute scripted steps, write .shots/<task>/<name>.png.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { _electron as electron } from '@playwright/test'
import { root } from './lib/aliases.mjs'
import { buildIso, removeIso } from './lib/build-iso.mjs'
import { electronBinary, scrubbedEnv, taskId } from './lib/electron-env.mjs'
import { loadTs } from './lib/load-ts.mjs'
import { parseShotArgs } from './lib/shot-args.mjs'

// The skin list comes from @shared/skins, loaded with the repo's TypeScript loader.
const { SKINS } = await loadTs('src/shared/skins.ts')

let args
try {
  args = parseShotArgs(process.argv.slice(2), SKINS)
} catch (err) {
  console.error(err instanceof Error ? err.message : err)
  process.exit(2)
}

const { width, height, hash, dpr, theme, steps, name } = args
/** @type {import('@playwright/test').CDPSession | undefined} */
let cdp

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
  const launchOpts = {
    executablePath: electronBinary(),
    args: [dir],
    env,
    cwd: root
  }
  app = await electron.launch(launchOpts)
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
  if (theme) await page.emulateMedia({ colorScheme: theme })

  // Apply device scale factor via CDP if --dpr was given
  if (dpr !== undefined) {
    cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: dpr,
      mobile: false
    })
  }

  await page.waitForSelector('html[data-ready]', { timeout: 10_000, state: 'attached' })

  // Execute scripted steps in order
  for (const step of steps) {
    switch (step.type) {
      case 'click':
        await page.click(step.selector, { timeout: 5_000 })
        break
      case 'fill':
        await page.fill(step.selector, step.text, { timeout: 5_000 })
        break
      case 'press':
        await page.keyboard.press(step.key)
        break
      case 'wait':
        await page.waitForTimeout(step.ms)
        break
    }
  }

  const out = join(root, '.shots', taskId(), `${name}.png`)
  mkdirSync(join(root, '.shots', taskId()), { recursive: true })
  if (cdp) {
    // Playwright resets the emulation while capturing, so ask CDP for physical pixels directly.
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(out, Buffer.from(shot.data, 'base64'))
  } else {
    await page.screenshot({ path: out, scale: 'css' })
  }
  console.log(out)
} catch (err) {
  console.error(err instanceof Error ? err.message : err)
  process.exitCode = 1
} finally {
  await app?.close().catch(() => {})
  rmSync(userData, { recursive: true, force: true })
  if (dir) removeIso(dir)
}
