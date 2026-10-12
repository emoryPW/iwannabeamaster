/* global window, document, getComputedStyle */
// demo:true is the main-process bridge demo (English, host time); it ignores lang/now/tz/results. For those, start
// from a route with the renderer demo instead ("home?demo=1" or "home?empty=1"), where @first/@title do not work
// (use literal renderer ids like mastery/demo-m1). Each shot checks html.lang and data-skin against lang and skin.
// node scripts/shot-flow.mjs <flow.json> [--out <dir>]
// Scripted screenshots from a JSON step list (R10 builds the review pack on this).
// The file holds one flow object, an array of flows, or { "defaults": {...}, "flows": [...] }.
// A flow: { name, route, size, lang, theme, skin, grain, readable, now, tz, results, dpr, demo, timeScale, steps }.
//   route   start route, like `shot`: "home", "mastery/@first", "settings?x=1" (default "home")
//   demo    true starts with the demo world (IWBAM_DEMO=1) instead of an empty profile
//   timeScale  1 to 100: the app clock (IWBAM_TIME_SCALE, unpackaged only) runs that many times faster
//   steps   in order: { route } | { click } | { fill, text } | { press } | { wait: ms } | { waitFor }
//           | { scroll: { selector?, by?, to? } } | { time: virtualMs } | { shot: "name" }
//           a route step may use @first (first live root mastery) or @title:<Title>
//   scroll  sets scrollTop of the container (by = relative px, to = absolute px, one of them); without a selector it
//           takes the largest element that scrolls vertically, else the document, so no key presses are needed
//   time    advances the app clock by that many ms by waiting ms / timeScale real ms (a plain wait without timeScale);
//           the app's own timers tick once per real second, so a time step is only exact to about that
// One isolated build per run, one fresh Electron launch per flow, PNGs in
// .shots/<IWBAM_TASK>/<flow name>/<shot>.png (or <out>/<flow name>/ with --out).
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseShotArgs } from './lib/shot-args.mjs'

const FLOW_KEYS = [
  'name',
  'route',
  'size',
  'lang',
  'theme',
  'skin',
  'grain',
  'readable',
  'now',
  'tz',
  'results',
  'dpr',
  'demo',
  'timeScale',
  'steps'
]
const STEP_KEYS = ['route', 'click', 'fill', 'press', 'wait', 'waitFor', 'scroll', 'time', 'shot']

/**
 * @typedef {{ type: 'route', route: string } | { type: 'click', selector: string }
 *   | { type: 'fill', selector: string, text: string } | { type: 'press', key: string }
 *   | { type: 'wait', ms: number } | { type: 'waitFor', selector: string }
 *   | { type: 'scroll', selector?: string, by?: number, to?: number } | { type: 'time', ms: number }
 *   | { type: 'shot', name: string }} FlowStep
 */

/**
 * Validate one step object.
 * @param {unknown} raw
 * @param {string} where
 * @returns {FlowStep}
 */
export function parseStep(raw, where) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`${where}: a step must be an object`)
  }
  const o = /** @type {Record<string, unknown>} */ (raw)
  const keys = Object.keys(o).filter((k) => k !== 'text')
  const unknown = keys.filter((k) => !STEP_KEYS.includes(k))
  if (unknown.length) throw new Error(`${where}: unknown step key ${unknown[0]}`)
  if (keys.length !== 1)
    throw new Error(`${where}: a step needs exactly one of ${STEP_KEYS.join(', ')}`)
  const key = keys[0]
  const v = o[key]
  const str = (/** @type {string} */ what) => {
    if (typeof v !== 'string' || v === '')
      throw new Error(`${where}: ${what} must be a non-empty string`)
    return v
  }
  if (key !== 'fill' && 'text' in o) throw new Error(`${where}: text belongs to fill only`)
  switch (key) {
    case 'route':
      return { type: 'route', route: str('route').replace(/^[#/]+/, '') }
    case 'click':
      return { type: 'click', selector: str('click') }
    case 'fill':
      if (typeof o.text !== 'string') throw new Error(`${where}: fill needs a text string`)
      return { type: 'fill', selector: str('fill'), text: o.text }
    case 'press':
      return { type: 'press', key: str('press') }
    case 'wait':
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
        throw new Error(`${where}: wait must be a non-negative number of ms`)
      }
      return { type: 'wait', ms: v }
    case 'waitFor':
      return { type: 'waitFor', selector: str('waitFor') }
    case 'scroll': {
      if (v === null || typeof v !== 'object' || Array.isArray(v)) {
        throw new Error(`${where}: scroll must be an object { selector?, by?, to? }`)
      }
      const sc = /** @type {Record<string, unknown>} */ (v)
      const extra = Object.keys(sc).filter((k) => !['selector', 'by', 'to'].includes(k))
      if (extra.length) throw new Error(`${where}: unknown scroll key ${extra[0]}`)
      if (sc.selector !== undefined && (typeof sc.selector !== 'string' || sc.selector === '')) {
        throw new Error(`${where}: scroll selector must be a non-empty string`)
      }
      if ((sc.by === undefined) === (sc.to === undefined)) {
        throw new Error(`${where}: scroll needs exactly one of by, to`)
      }
      const n = sc.by ?? sc.to
      if (typeof n !== 'number' || !Number.isFinite(n)) {
        throw new Error(`${where}: scroll by/to must be a number of px`)
      }
      if (sc.to !== undefined && n < 0) throw new Error(`${where}: scroll to must not be negative`)
      return {
        type: 'scroll',
        ...(sc.selector === undefined ? {} : { selector: sc.selector }),
        ...(sc.by === undefined ? { to: n } : { by: n })
      }
    }
    case 'time':
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
        throw new Error(`${where}: time must be a non-negative number of virtual ms`)
      }
      return { type: 'time', ms: v }
    default: {
      const name = str('shot')
      if (!/^[A-Za-z0-9._-]+$/.test(name)) {
        throw new Error(`${where}: shot name may use letters, digits, . _ - only, got: ${name}`)
      }
      return { type: 'shot', name }
    }
  }
}

/**
 * True when the start route itself selects the renderer's own demo/empty world (`?demo=1` / `?empty=1`),
 * the only path that honors the lang/now/tz/results startup flags. Main-process `demo:true` is a different
 * thing: a bridge demo with English and host time.
 * @param {string} route
 */
export function selectsRendererWorld(route) {
  return /[?&](demo|empty)=1(&|$)/.test(route)
}

/**
 * Fail when the page does not show the requested language or skin. No relabeling, no retry.
 * @param {{ name: string, lang?: string, skin?: string }} flow
 * @param {{ lang: string | null | undefined, skin: string | null | undefined }} actual
 */
export function assertAppearance(flow, actual) {
  for (const k of /** @type {const} */ (['lang', 'skin'])) {
    if (flow[k] !== undefined && flow[k] !== actual[k]) {
      throw new Error(
        `flow ${flow.name}: requested ${k} ${flow[k]} but the page has ${k} ${actual[k] || '(none)'}; ` +
          'the startup flags were not honored (see the demo/demo:true note in scripts/shot-flow.mjs)'
      )
    }
  }
}

/**
 * Turn parsed JSON into validated flows. The start state goes through parseShotArgs, so every option is
 * validated exactly like `npm run shot`.
 * @param {unknown} json
 * @param {readonly string[]} knownSkins
 */
export function parseFlows(json, knownSkins) {
  let defaults = {}
  let list
  if (Array.isArray(json)) list = json
  else if (json && typeof json === 'object' && 'flows' in json) {
    const j = /** @type {{ defaults?: object, flows: unknown }} */ (json)
    if (!Array.isArray(j.flows)) throw new Error('"flows" must be an array')
    defaults = j.defaults ?? {}
    list = j.flows
  } else list = [json]
  if (list.length === 0) throw new Error('no flows')
  const seen = new Set()
  return list.map((raw, i) => {
    const where = `flow ${i + 1}`
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error(`${where}: must be an object`)
    }
    const f = { ...defaults, .../** @type {Record<string, unknown>} */ (raw) }
    const unknown = Object.keys(f).filter((k) => !FLOW_KEYS.includes(k))
    if (unknown.length) throw new Error(`${where}: unknown key ${unknown[0]}`)
    const name = f.name === undefined ? `flow-${i + 1}` : f.name
    if (typeof name !== 'string' || !/^[A-Za-z0-9._-]+$/.test(name)) {
      throw new Error(`${where}: name may use letters, digits, . _ - only`)
    }
    if (seen.has(name)) throw new Error(`${where}: duplicate flow name ${name}`)
    seen.add(name)
    const argv = [typeof f.route === 'string' && f.route ? f.route : 'home', name]
    for (const k of ['size', 'lang', 'theme', 'skin', 'grain', 'now', 'tz', 'results', 'dpr']) {
      if (f[k] !== undefined) argv.push(`--${k}`, String(f[k]))
    }
    if (f.readable === true) argv.push('--readable')
    else if (f.readable !== undefined && f.readable !== false) {
      throw new Error(`${where}: readable must be true or false`)
    }
    if (f.demo !== undefined && typeof f.demo !== 'boolean') {
      throw new Error(`${where}: demo must be true or false`)
    }
    if (
      f.timeScale !== undefined &&
      (typeof f.timeScale !== 'number' || !(f.timeScale >= 1 && f.timeScale <= 100))
    ) {
      throw new Error(`${where}: timeScale must be a number from 1 to 100`)
    }
    const startRoute = argv[0]
    const renderer = selectsRendererWorld(startRoute)
    if (f.demo === true && !renderer) {
      const clash = ['lang', 'now', 'tz', 'results'].filter((k) => f[k] !== undefined)
      if (clash.length) {
        throw new Error(
          `${where} (${name}): demo:true (main-process bridge demo) ignores ${clash.join(', ')}; ` +
            'those startup flags are only honored by the renderer demo. Drop demo:true and start from ' +
            'a route like "home?demo=1" (or "home?empty=1") to use them, or drop the flags to keep the bridge demo.'
        )
      }
    }
    let shot
    try {
      shot = parseShotArgs(argv, knownSkins)
    } catch (err) {
      throw new Error(`${where} (${name}): ${err instanceof Error ? err.message : err}`, {
        cause: err
      })
    }
    const rawSteps = f.steps === undefined ? [] : f.steps
    if (!Array.isArray(rawSteps)) throw new Error(`${where}: steps must be an array`)
    const steps = rawSteps.map((s, j) => parseStep(s, `${where} step ${j + 1}`))
    if (renderer) {
      const alias = steps.find((s) => s.type === 'route' && s.route.startsWith('mastery/@'))
      if (alias) {
        throw new Error(
          `${where} (${name}): route ${alias.route} resolves through the preload bridge, which a renderer ` +
            'demo/empty flow does not use. Use a literal renderer id such as mastery/demo-m1.'
        )
      }
    }
    const shots = steps.filter((s) => s.type === 'shot').map((s) => s.name)
    if (shots.length === 0) throw new Error(`${where} (${name}): no shot step`)
    if (new Set(shots).size !== shots.length)
      throw new Error(`${where} (${name}): duplicate shot name`)
    return {
      name,
      width: shot.width,
      height: shot.height,
      dpr: shot.dpr,
      theme: shot.theme,
      lang: shot.lang,
      skin: shot.skin,
      hash: shot.hash,
      demo: f.demo === true,
      timeScale: f.timeScale ?? 1,
      steps
    }
  })
}

/**
 * Scroll one container. Runs in the page; exported only as text for page.evaluate, so it is self-contained.
 * @param {{ selector?: string, by?: number, to?: number }} a
 */
function scrollInPage(a) {
  let el = a.selector ? document.querySelector(a.selector) : null
  if (a.selector && !el) throw new Error(`scroll: no element matches ${a.selector}`)
  if (!el) {
    let best = 0
    for (const e of document.querySelectorAll('*')) {
      const oy = getComputedStyle(e).overflowY
      const room = e.scrollHeight - e.clientHeight
      if ((oy === 'auto' || oy === 'scroll') && room > best && e.clientHeight > 0) {
        best = room
        el = e
      }
    }
    el = el ?? document.scrollingElement ?? document.documentElement
  }
  el.scrollTop = a.to ?? el.scrollTop + (a.by ?? 0)
  return el.scrollTop
}

export function pageSelector(route) {
  const name = route.replace(/^[#/]+/, '').split('?')[0].split('/')[0] || 'home'
  return `[data-testid="page-${name}"]`
}

export async function navigateRoute(page, route) {
  await page.evaluate(async (r) => {
    const hash = `#/${r}`
    if (window.location.hash === hash) return
    await new Promise((resolve) => {
      window.addEventListener('hashchange', resolve, { once: true })
      window.location.hash = hash
    })
  }, route)
  // data-ready only covers the first route, not later lazy page loads.
  await page.waitForSelector(pageSelector(route), { timeout: 10_000 })
  await page.waitForSelector('[data-testid="page-loading"]', {
    timeout: 10_000,
    state: 'hidden'
  })
}

/** Resolve @first and @title:<Title> in a route step against the live document. */
async function resolveRoute(page, route) {
  if (!route.startsWith('mastery/@')) return route
  const ref = route.slice('mastery/'.length)
  const id = await page.evaluate(async (r) => {
    const snap = await window.iwbam.invoke('core:snapshot', undefined)
    const roots = snap.doc.nodes.filter((n) => n.parentId === null && n.deletedAt === null)
    const hit = r === '@first' ? roots[0] : roots.find((n) => n.title === r.slice('@title:'.length))
    return hit ? hit.id : null
  }, ref)
  if (!id) throw new Error(`route ${route}: no such mastery`)
  return `mastery/${id}`
}

async function main() {
  const argv = process.argv.slice(2).filter((a) => a !== '--')
  let file
  let outBase
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') outBase = argv[++i]
    else if (!file) file = argv[i]
    else throw new Error(`unexpected argument: ${argv[i]}`)
  }
  if (!file) throw new Error('usage: node scripts/shot-flow.mjs <flow.json> [--out <dir>]')
  const { _electron: electron } = await import('@playwright/test')
  const { root } = await import('./lib/aliases.mjs')
  const { buildIso, removeIso } = await import('./lib/build-iso.mjs')
  const { electronBinary, scrubbedEnv, taskId } = await import('./lib/electron-env.mjs')
  const { loadTs } = await import('./lib/load-ts.mjs')
  const { SKINS } = await loadTs('src/shared/skins.ts')
  const flows = parseFlows(JSON.parse(readFileSync(file, 'utf8')), SKINS)
  const base = outBase
    ? isAbsolute(outBase)
      ? outBase
      : resolve(process.cwd(), outBase)
    : join(root, '.shots', taskId())

  const dir = await buildIso()
  const written = []
  try {
    for (const flow of flows) {
      const userData = mkdtempSync(join(tmpdir(), 'iwbam-flow-'))
      const demoBefore = new Set(readdirSync(tmpdir()).filter((n) => n.startsWith('iwbam-demo-')))
      let app
      try {
        app = await electron.launch({
          executablePath: electronBinary(),
          args: [dir],
          cwd: root,
          env: scrubbedEnv({
            IWBAM_USER_DATA: userData,
            IWBAM_STEAM: 'mock',
            IWBAM_START_HASH: flow.hash,
            ...(flow.demo ? { IWBAM_DEMO: '1' } : {}),
            ...(flow.timeScale > 1 ? { IWBAM_TIME_SCALE: String(flow.timeScale) } : {})
          })
        })
        const page = await app.firstWindow()
        const bw = await app.browserWindow(page)
        await bw.evaluate(
          (win, [w, h]) => {
            win.setMinimumSize(1, 1)
            win.setContentSize(w, h)
          },
          [flow.width, flow.height]
        )
        await page.setViewportSize({ width: flow.width, height: flow.height })
        if (flow.theme) await page.emulateMedia({ colorScheme: flow.theme })
        let cdp
        if (flow.dpr !== undefined) {
          cdp = await page.context().newCDPSession(page)
          await cdp.send('Emulation.setDeviceMetricsOverride', {
            width: flow.width,
            height: flow.height,
            deviceScaleFactor: flow.dpr,
            mobile: false
          })
        }
        await page.waitForSelector('html[data-ready]', { timeout: 10_000, state: 'attached' })
        const checkAppearance = async () =>
          assertAppearance(
            flow,
            await page.evaluate(() => ({
              lang: document.documentElement.lang,
              skin: document.documentElement.dataset.skin
            }))
          )
        await checkAppearance()
        const outDir = join(base, flow.name)
        mkdirSync(outDir, { recursive: true })
        for (const step of flow.steps) {
          switch (step.type) {
            case 'route': {
              const route = await resolveRoute(page, step.route)
              await navigateRoute(page, route)
              break
            }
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
            case 'scroll':
              await page.evaluate(scrollInPage, {
                selector: step.selector,
                by: step.by,
                to: step.to
              })
              break
            case 'time':
              await page.waitForTimeout(step.ms / flow.timeScale)
              break
            case 'waitFor':
              await page.waitForSelector(step.selector, { timeout: 10_000 })
              break
            case 'shot': {
              await checkAppearance()
              const out = join(outDir, `${step.name}.png`)
              if (cdp) {
                const s = await cdp.send('Page.captureScreenshot', { format: 'png' })
                writeFileSync(out, Buffer.from(s.data, 'base64'))
              } else await page.screenshot({ path: out, scale: 'css' })
              written.push(out)
              console.log(out)
            }
          }
        }
      } finally {
        await app?.close().catch(() => {})
        rmSync(userData, { recursive: true, force: true })
        for (const n of readdirSync(tmpdir())) {
          if (n.startsWith('iwbam-demo-') && !demoBefore.has(n)) {
            rmSync(join(tmpdir(), n), { recursive: true, force: true })
          }
        }
      }
    }
  } finally {
    removeIso(dir)
  }
  console.log(`${written.length} screenshots from ${flows.length} flows`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err)
    process.exit(1)
  })
}
