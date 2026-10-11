/* global window, document, getComputedStyle */
// node scripts/measure-idle.mjs [--scenarios home,mastery-graph,results,hidden] [--seconds 30] [--settle 10]
//   [--json <file>] [--no-budget] [--freeze] [--skin <id>]
// Idle CPU and memory of the real app (isolated build, demo world, mock Steam). Per scenario the app is launched
// fresh, settled, then `ps` samples the main process and its descendants (GPU, network, renderer) for --seconds:
// CPU = delta of cumulative CPU time / seconds (percent of one core), RSS = sum over the processes per second.
// Also counts requestAnimationFrame calls and reads document.getAnimations() to prove nothing runs per frame and
// that html[data-hidden] pauses the .pq-anim flame. Budgets (PLAN 10): CPU < 3 %, RSS < 600 MB; exit 1 over.
// --freeze is a diagnostic: it injects animation:none to show the cost without CSS animations.
// Extra scenario hidden-fx (not in the default run): the promotion beat's MaterialBadge sheet and the halos must
// all be paused under html[data-hidden]; any running one exits 1 (the per-element states are in the JSON `fx`).
// Extra scenario flashy: home with html[data-flashy] (the sheen scheduler runs; budget CPU < 3 %).
// Its matched baseline is route:home?demo=1 (same in-memory demo transport), NOT home (real bridge).
// Extra scenario route:<path> measures any route, e.g. route:settings as a static baseline.
// Windows has no `ps`; run this on macOS or Linux only.
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { loadavg, tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

export const BUDGET_CPU_PCT = 3
export const BUDGET_RSS_MB = 600
export const SCENARIOS = ['home', 'mastery-graph', 'results', 'hidden']
/**
 * Not in the default run. `hidden-fx` opens the real material promotion beat (MaterialBadge sheet and the two
 * celebration halos), hides the window and checks that Chromium reports every one of those animations as paused.
 */
export const EXTRA_SCENARIOS = ['hidden-fx', 'flashy']
const FX_HASH = '#/achievements?demo=1&celebrate=material:practice-day:5&results=never'
const FX_SELECTOR = '.pq-mat-fx .pq-mat-sheet, .pq-cel-halo1, .pq-cel-halo2'

/**
 * The hidden-fx verdict. `fx` is one entry per matched element: { name, play, anims } (computed animation name and
 * play-state, play states of its Animation objects). Returns messages; empty means every animation is paused.
 */
export function fxViolations(fx, dataHidden) {
  const msgs = []
  if (!dataHidden) msgs.push('html[data-hidden] is not set')
  const animated = fx.filter((e) => e.name !== 'none')
  if (animated.length === 0) msgs.push('no animated MaterialBadge or halo element found')
  for (const part of ['pq-mat-sheet', 'pq-cel-halo']) {
    if (!animated.some((e) => e.cls.includes(part))) msgs.push(`no animated ${part} element found`)
  }
  for (const e of animated) {
    if (e.play !== 'paused') msgs.push(`${e.cls}: animation-play-state ${e.play}`)
    if (e.anims.some((a) => a === 'running')) msgs.push(`${e.cls}: an animation is running`)
  }
  return msgs
}

/** "1:02.34", "12:01:02", "0:00.17" (ps time columns) to seconds. */
export function parseCpuTime(text) {
  const t = text.trim()
  if (!/^(\d+-)?(\d+:)?\d+:\d+(\.\d+)?$/.test(t)) throw new Error(`bad cpu time: ${text}`)
  let days = 0
  let rest = t
  const dash = rest.indexOf('-')
  if (dash >= 0) {
    days = Number(rest.slice(0, dash))
    rest = rest.slice(dash + 1)
  }
  const parts = rest.split(':').map(Number)
  let sec = 0
  for (const p of parts) sec = sec * 60 + p
  return days * 86400 + sec
}

/** Lines of `ps -A -o pid=,ppid=,rss=,time=` to rows. Lines that do not parse are skipped. */
export function parsePs(text) {
  const rows = []
  for (const line of text.split('\n')) {
    const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s*$/.exec(line)
    if (!m) continue
    try {
      rows.push({
        pid: Number(m[1]),
        ppid: Number(m[2]),
        rssKb: Number(m[3]),
        cpuSec: parseCpuTime(m[4])
      })
    } catch {
      /* skip */
    }
  }
  return rows
}

/** The root row and all its descendants. */
export function descendants(rows, rootPid) {
  const out = new Set([rootPid])
  let grew = true
  while (grew) {
    grew = false
    for (const r of rows) {
      if (!out.has(r.pid) && out.has(r.ppid)) {
        out.add(r.pid)
        grew = true
      }
    }
  }
  return rows.filter((r) => out.has(r.pid))
}

/**
 * Reduce samples to the verdict numbers.
 * @param {{ t: number, procs: { pid: number, rssKb: number, cpuSec: number }[] }[]} samples t in seconds
 */
export function summarize(samples) {
  if (samples.length < 2) throw new Error('need at least two samples')
  const first = samples[0]
  const last = samples[samples.length - 1]
  const byPid = (s) => new Map(s.procs.map((p) => [p.pid, p.cpuSec]))
  const a = byPid(first)
  let cpuSec = 0
  const per = []
  for (const p of last.procs) {
    const d = Math.max(0, p.cpuSec - (a.get(p.pid) ?? p.cpuSec))
    cpuSec += d
    per.push({ pid: p.pid, cpuSec: d })
  }
  const span = last.t - first.t
  const mb = samples.map((s) => s.procs.reduce((x, p) => x + p.rssKb, 0) / 1024)
  return {
    seconds: span,
    processes: last.procs.length,
    cpuSec,
    perProcessCpuPct: per.map((p) => ({
      pid: p.pid,
      cpuPct: span > 0 ? (p.cpuSec / span) * 100 : 0
    })),
    cpuPct: span > 0 ? (cpuSec / span) * 100 : 0,
    rssAvgMb: mb.reduce((x, y) => x + y, 0) / mb.length,
    rssMaxMb: Math.max(...mb),
    rssMinMb: Math.min(...mb)
  }
}

/** Budget check of one summary. */
export function overBudget(s) {
  const over = []
  if (s.cpuPct >= BUDGET_CPU_PCT) over.push(`cpu ${s.cpuPct.toFixed(2)} % >= ${BUDGET_CPU_PCT} %`)
  if (s.rssMaxMb >= BUDGET_RSS_MB)
    over.push(`rss ${s.rssMaxMb.toFixed(0)} MB >= ${BUDGET_RSS_MB} MB`)
  return over
}

export function parseArgs(argv) {
  const o = {
    scenarios: [...SCENARIOS],
    seconds: 30,
    settle: 10,
    json: undefined,
    budget: true,
    freeze: false,
    skin: undefined
  }
  const args = argv.filter((a) => a !== '--')
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    const val = () => {
      const v = args[++i]
      if (v === undefined) throw new Error(`Missing value for ${a}`)
      return v
    }
    if (a === '--scenarios') {
      o.scenarios = val().split(',').filter(Boolean)
      const known = [...SCENARIOS, ...EXTRA_SCENARIOS]
      const bad = o.scenarios.find((s) => !known.includes(s) && !/^route:[^\s,]+$/.test(s))
      if (bad)
        throw new Error(`Unknown scenario: ${bad}; known: ${known.join(', ')} or route:<path>`)
      if (o.scenarios.length === 0) throw new Error('--scenarios is empty')
    } else if (a === '--seconds' || a === '--settle') {
      const n = Number(val())
      if (!Number.isFinite(n) || n < (a === '--seconds' ? 2 : 0)) throw new Error(`Invalid ${a}`)
      o[a.slice(2)] = n
    } else if (a === '--json') o.json = val()
    else if (a === '--no-budget') o.budget = false
    else if (a === '--freeze') o.freeze = true
    else if (a === '--skin') o.skin = val()
    else throw new Error(`Unknown argument: ${a}`)
  }
  return o
}

/** Appends &skin=<id> to a start hash (the --skin option). */
const withSkin = (hash, skin) =>
  skin ? `${hash}${hash.includes('?') ? '&' : '?'}skin=${skin}` : hash

const psSnapshot = () =>
  parsePs(execFileSync('ps', ['-A', '-o', 'pid=,ppid=,rss=,time='], { encoding: 'utf8' }))

async function measure(scenario, opts, ctxt) {
  const { electron, root, electronBinary, scrubbedEnv, dir } = ctxt
  const userData = mkdtempSync(join(tmpdir(), 'iwbam-idle-'))
  const demoBefore = new Set(readdirSync(tmpdir()).filter((n) => n.startsWith('iwbam-demo-')))
  let app
  let hiddenMode = null
  try {
    app = await electron.launch({
      executablePath: electronBinary(),
      args: [dir],
      cwd: root,
      env: scrubbedEnv({
        IWBAM_USER_DATA: userData,
        IWBAM_STEAM: 'mock',
        IWBAM_DEMO: '1',
        IWBAM_START_HASH: withSkin(
          scenario === 'results'
            ? '#/results?results=always'
            : scenario === 'hidden-fx'
              ? FX_HASH
              : scenario === 'flashy'
                ? '#/home?demo=1&flashy=1'
                : scenario.startsWith('route:')
                  ? `#/${scenario.slice(6).replace(/^[#/]+/, '')}`
                  : '#/home',
          opts.skin
        )
      })
    })
    const page = await app.firstWindow()
    await page.addInitScript(() => {
      window.__raf = 0
      const orig = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = (cb) => {
        window.__raf++
        return orig(cb)
      }
    })
    await page.reload()
    const bw = await app.browserWindow(page)
    await bw.evaluate((win) => {
      win.setMinimumSize(1, 1)
      win.setContentSize(1280, 800)
    })
    await page.waitForSelector('html[data-ready]', { timeout: 15_000, state: 'attached' })
    if (scenario === 'mastery-graph') {
      const id = await page.evaluate(async () => {
        const snap = await window.iwbam.invoke('core:snapshot', undefined)
        return snap.doc.nodes.find((n) => n.parentId === null && n.deletedAt === null)?.id ?? null
      })
      if (!id) throw new Error('demo world has no mastery')
      await page.evaluate((i) => {
        window.location.hash = `#/mastery/${i}`
      }, id)
      await page.click('[role=tab][id$="-tab-graph"]', { timeout: 10_000 })
    }
    if (scenario === 'hidden-fx') {
      await page.waitForSelector('[role=dialog]', { timeout: 15_000 })
      // The halos belong to rank-up and gold-tier beats, which a dev hash cannot reach (the material beat has none).
      // So probe elements with the halos' real class names are mounted: that exercises the stylesheet's pause rule,
      // not the Stage component (celebration.pixel.test.tsx covers which classes Stage renders).
      await page.evaluate(() => {
        for (const c of ['pq-cel-halo1', 'pq-cel-halo2']) {
          const e = document.createElement('div')
          e.className = `pq-cel-halo ${c} pq-anim`
          e.dataset.probe = ''
          document.body.append(e)
        }
      })
    }
    if (scenario === 'hidden' || scenario === 'hidden-fx') {
      await bw.evaluate((win) => {
        win.minimize()
        win.hide()
      })
      await page.waitForFunction(() => document.hidden, null, { timeout: 5_000 }).catch(() => {})
      hiddenMode = (await page.evaluate(() => document.hidden))
        ? 'real'
        : 'emulated (the OS window state did not reach document.hidden; getters overridden, visibilitychange fired)'
      if (hiddenMode !== 'real') {
        await page.evaluate(() => {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
          Object.defineProperty(document, 'visibilityState', {
            configurable: true,
            get: () => 'hidden'
          })
          document.dispatchEvent(new Event('visibilitychange'))
        })
      }
    }
    await new Promise((r) => setTimeout(r, opts.settle * 1000))

    if (opts.freeze) {
      // Diagnostic: kill every CSS animation to see what the page costs without them.
      await page.addStyleTag({
        content: '*,*::before,*::after{animation:none!important;transition:none!important}'
      })
    }
    const state = await page.evaluate((fxSel) => {
      const anims = document.getAnimations()
      return {
        hidden: document.hidden,
        dataHidden: 'hidden' in document.documentElement.dataset,
        dataFlashy: 'flashy' in document.documentElement.dataset,
        skin: document.documentElement.dataset.skin ?? null,
        route: window.location.hash,
        list: anims.map((a) => ({
          name: a.animationName ?? a.transitionProperty ?? '',
          target: (() => {
            const t = a.effect && a.effect.target
            return t
              ? `${t.tagName.toLowerCase()}.${(t.getAttribute('class') ?? '').split(' ').join('.')}`
              : ''
          })(),
          state: a.playState
        })),
        running: anims.filter((a) => a.playState === 'running').length,
        paused: anims.filter((a) => a.playState === 'paused').length,
        fx: [...document.querySelectorAll(fxSel)].map((e) => {
          const cs = getComputedStyle(e)
          const c = e.getAttribute('class') ?? ''
          return {
            cls: c.split(' ').join('.'),
            name: cs.animationName,
            play: cs.animationPlayState,
            anims: e.getAnimations().map((a) => a.playState)
          }
        }),
        pqAnimPlayStates: [...document.querySelectorAll('.pq-anim')].map(
          (e) => getComputedStyle(e).animationPlayState
        ),
        pqAnim: document.querySelectorAll('.pq-anim').length,
        raf: window.__raf
      }
    }, FX_SELECTOR)
    if (scenario === 'flashy' && !state.dataFlashy)
      throw new Error('flashy: html[data-flashy] is not set (the flashy=1 hash was not honoured)')
    const pid = app.process().pid
    const samples = []
    const t0 = Date.now()
    for (let s = 0; s <= opts.seconds; s++) {
      samples.push({ t: (Date.now() - t0) / 1000, procs: descendants(psSnapshot(), pid) })
      if (s < opts.seconds) await new Promise((r) => setTimeout(r, 1000))
    }
    const after = await page.evaluate(() => window.__raf)
    return {
      scenario,
      ...summarize(samples),
      rafCalls: after - state.raf,
      hiddenMode,
      loadAvg1: loadavg()[0],
      hidden: state.hidden,
      dataHidden: state.dataHidden,
      skin: state.skin,
      route: state.route,
      animations: state.list,
      runningAnimations: state.running,
      pausedAnimations: state.paused,
      pqAnimElements: state.pqAnim,
      pqAnimPlayStates: state.pqAnimPlayStates,
      fx: state.fx,
      fxViolations: scenario === 'hidden-fx' ? fxViolations(state.fx, state.dataHidden) : []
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

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  const { _electron: electron } = await import('@playwright/test')
  const { root } = await import('./lib/aliases.mjs')
  const { buildIso, removeIso } = await import('./lib/build-iso.mjs')
  const { electronBinary, scrubbedEnv } = await import('./lib/electron-env.mjs')
  const dir = await buildIso()
  const results = []
  try {
    for (const scenario of opts.scenarios) {
      const r = await measure(scenario, opts, { electron, root, electronBinary, scrubbedEnv, dir })
      results.push(r)
      console.log(
        `${scenario.padEnd(14)} cpu ${r.cpuPct.toFixed(2)} %  rss avg ${r.rssAvgMb.toFixed(0)} MB max ${r.rssMaxMb.toFixed(0)} MB  ` +
          `load ${r.loadAvg1.toFixed(1)}  procs ${r.processes} (${r.perProcessCpuPct.map((p) => p.cpuPct.toFixed(1)).join('/')} %)  raf ${r.rafCalls}  anim running ${r.runningAnimations} paused ${r.pausedAnimations}  ` +
          `hidden ${r.hidden}/${r.dataHidden}  skin ${r.skin}`
      )
    }
  } finally {
    removeIso(dir)
  }
  if (opts.json) writeFileSync(opts.json, JSON.stringify(results, null, 2))
  const failures = results.flatMap((r) => [
    ...overBudget(r).map((m) => `${r.scenario}: ${m}`),
    ...(r.fxViolations ?? []).map((m) => `${r.scenario}: ${m}`)
  ])
  for (const f of failures) console.error(`OVER BUDGET ${f}`)
  if (opts.budget && failures.length) process.exit(1)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err)
    process.exit(1)
  })
}
