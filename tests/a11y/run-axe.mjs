/* global process, console, document, axe, getComputedStyle */
// node tests/a11y/run-axe.mjs [--skins pixel] [--routes a,b] [--langs en,zh-CN] [--themes dark]
//   [--motion reduce,no-preference] [--no-states] [--json <file>]
// Real-Chromium axe pass with colour contrast ON, wcag2a/aa/21/22aa and best-practice.
// Default: skin pixel, the 13 routes, en and zh-CN, dark theme, reduced motion, plus the key states
// (HUD popover, bar options, a dialog, mastery tabs, wall tabs, Readable text, grain 2).
// Only built skins run (today: pixel, ukiyoe, danqing, tabletop, card-album). The un-skinned fallback frame is covered in jsdom
// (tests/a11y/screens.axe.test.ts), because without data-skin the app mixes pixel parts with the old CSS.
// Violations fail the run; `incomplete` results are listed with their colours and the ratio computed here
// (axe cannot decide over canvases and images), and never fail it.
// Builds once in isolation, launches Electron per skin x language x theme x motion, navigates by hash.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { root } from '../../scripts/lib/aliases.mjs'
import { buildIso, removeIso } from '../../scripts/lib/build-iso.mjs'
import { ROUTES, flag, goRoute, launchApp, listArg, startHash, waitForRoute } from './lib/app.mjs'

const SKINS = listArg('skins', ['pixel'])
const BUILT = ['pixel', 'ukiyoe', 'danqing', 'tabletop', 'card-album']
for (const k of SKINS)
  if (!BUILT.includes(k)) {
    console.log(`unknown or unbuilt skin "${k}" (built: ${BUILT.join(', ')})`)
    process.exit(2)
  }
const ROUTE_LIST = listArg('routes', ROUTES)
const LANGS = listArg('langs', ['en', 'zh-CN'])
const MOTIONS = listArg('motion', ['reduce'])
const STATES = !flag('no-states') && listArg('routes', null) === null
const jsonOut = listArg('json', [null])[0]
const themesFor = (skin) =>
  listArg(
    'themes',
    skin === 'pixel' || skin === 'card-album'
      ? ['dark']
      : skin === 'ukiyoe' || skin === 'danqing' || skin === 'tabletop'
        ? ['light']
        : ['light', 'dark']
  )

/** Key states: a route, optional start-hash extras and click steps; `wait` is a selector that must appear. */
const STATES_LIST = [
  {
    name: 'hud-more',
    route: 'home',
    tier: 'medium',
    width: { ukiyoe: 1000, danqing: 1000, tabletop: 1000, 'card-album': 1000 },
    click: ['[data-testid=hud-more]'],
    wait: '[data-testid=hud-more-panel]'
  },
  {
    name: 'bar-options',
    route: 'home',
    tier: 'compact',
    only: ['pixel'],
    click: ['[data-testid=bar-options]', '[aria-controls=bar-options-panel]'],
    wait: '#bar-options-panel'
  },
  {
    name: 'manual-entry',
    route: 'log',
    click: ['[data-testid=manual-entry-open] >> nth=0'],
    wait: '[role=dialog]'
  },
  { name: 'mastery-graph', route: 'mastery/demo-m1', click: ['[role=tab] >> nth=1'] },
  { name: 'mastery-mosaic', route: 'mastery/demo-m1', click: ['[role=tab] >> nth=2'] },
  { name: 'wall-flame', route: 'achievements', click: ['[data-testid=inv-tab-flame]'] },
  { name: 'wall-list', route: 'achievements', click: ['[data-testid=inv-view-list]'] },
  { name: 'readable', route: 'settings', extra: '&readable=1' },
  { name: 'grain-2', route: 'home', extra: '&grain=2' },
  { name: 'grain-3-stats', route: 'stats', extra: '&grain=3' }
]

const axeSource = readFileSync(join(root, 'node_modules/axe-core/axe.min.js'), 'utf8')
let bad = 0
const incompletes = []
const failures = []

async function axeOnce(page) {
  await page.evaluate(axeSource)
  return page.evaluate(async () => {
    const r = await axe.run(document, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']
      }
    })
    const html = document.documentElement
    const cc = r.passes.find((p) => p.id === 'color-contrast')
    const sel = (n) => n.target.join(' ')
    const errored = r.incomplete.some((v) =>
      v.nodes.some((n) => n.none.some((c) => c.id === 'error-occurred'))
    )
    return {
      ctx: {
        theme: html.dataset.theme,
        lang: html.lang,
        skin: html.dataset.skin ?? null,
        checked: cc ? cc.nodes.length : 0,
        errored
      },
      list: r.violations.map((v) => ({
        id: v.id,
        help: v.help,
        nodes: v.nodes.map(
          (n) => `${sel(n)} :: ${(n.any[0]?.message ?? n.failureSummary ?? '').split('\n')[0]}`
        )
      })),
      incomplete: r.incomplete.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => {
          const out = { sel: sel(n), why: n.any[0]?.message ?? '', data: n.any[0]?.data ?? null }
          if (v.id !== 'color-contrast') return out
          // Palette arithmetic: the element's own colour against the first opaque background above it.
          try {
            const el = document.querySelector(n.target[0])
            const rgba = (c) => {
              const m = /rgba?\(([^)]+)\)/.exec(c)
              if (!m) return null
              const q = m[1]
                .split(/[ ,/]+/)
                .filter(Boolean)
                .map(Number)
              return { c: q.slice(0, 3), a: q[3] ?? 1 }
            }
            const L = (c) => {
              const f = (u) => ((u /= 255) <= 0.03928 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4)
              return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
            }
            const hex = (c) =>
              `#${c.map((u) => Math.round(u).toString(16).padStart(2, '0')).join('')}`
            const cs = getComputedStyle(el)
            const fg = rgba(cs.color)
            if (fg && fg.a === 0) out.transparent = true
            let bg = null
            let image = false
            for (let e = el; e && !bg; e = e.parentElement) {
              const st = getComputedStyle(e)
              if (st.backgroundImage !== 'none') image = true
              const b = rgba(st.backgroundColor)
              if (b && b.a >= 1) bg = b.c
            }
            if (fg && bg && fg.a > 0) {
              const [hi, lo] = [L(fg.c), L(bg)].sort((x, y) => y - x)
              const px = parseFloat(cs.fontSize)
              const large = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700)
              out.palette = {
                fg: hex(fg.c),
                bg: hex(bg),
                ratio: Number(((hi + 0.05) / (lo + 0.05)).toFixed(2)),
                need: large ? 3 : 4.5,
                image
              }
            }
          } catch {
            // leave the palette out
          }
          return out
        })
      }))
    }
  })
}

/**
 * One axe pass. When the colour-contrast rule aborts ("Element midpoint exceeds the grid bounds": a tall
 * scroller such as the Outline puts rows below the window), the page is measured again in a 2400 px high
 * window, so the rule sees every row. The window is restored afterwards.
 */
async function runAxe(page) {
  const first = await axeOnce(page)
  if (!first.ctx.errored) return first
  const size = page.viewportSize() ?? { width: 1280, height: 800 }
  await page.setViewportSize({ width: size.width, height: 2400 })
  await page.waitForTimeout(800)
  try {
    const second = await axeOnce(page)
    second.ctx.tall = true
    return second
  } finally {
    await page.setViewportSize(size)
    await page.waitForTimeout(300)
  }
}

function report(label, res, expect) {
  const { ctx, list, incomplete } = res
  if (
    ctx.theme !== expect.theme ||
    ctx.lang !== expect.lang ||
    ctx.skin !== expect.skin ||
    ctx.checked === 0
  ) {
    bad++
    failures.push({ label, id: 'context', node: JSON.stringify(ctx) })
    console.log(`FAIL ${label}: bad context ${JSON.stringify(ctx)}`)
  }
  if (list.length === 0 && ctx.checked > 0)
    console.log(`ok   ${label} (contrast nodes ${ctx.checked})`)
  for (const v of list) {
    bad++
    console.log(`FAIL ${label}: ${v.id} - ${v.help}`)
    for (const n of v.nodes.slice(0, 8)) console.log(`       ${n}`)
    for (const n of v.nodes) failures.push({ label, id: v.id, node: n })
  }
  for (const v of incomplete)
    for (const n of v.nodes) {
      const p = n.palette
      const arith = n.transparent
        ? ' text is transparent (an overlay control; the painted face is another element)'
        : p
          ? ` palette ${p.fg} on ${p.bg} = ${p.ratio} (need ${p.need}${p.image ? ', a picture sits somewhere above' : ''})`
          : ' palette unresolved'
      incompletes.push({
        label,
        rule: v.id,
        sel: n.sel,
        why: n.why,
        palette: p ?? null,
        transparent: Boolean(n.transparent),
        line: `${label}: ${v.id} ${n.sel} :: ${n.why}${arith}`
      })
    }
}

let dir
try {
  dir = await buildIso()
  for (const skin of SKINS)
    for (const theme of themesFor(skin))
      for (const lang of LANGS)
        for (const motion of MOTIONS) {
          const tag = `${skin} ${lang} ${theme} ${motion}`
          let run
          try {
            run = await launchApp(dir, {
              hash: startHash({ route: ROUTE_LIST[0], lang, theme, skin })
            })
            const { page } = run
            await page.setViewportSize({ width: 1280, height: 800 })
            await page.emulateMedia({ colorScheme: theme, reducedMotion: motion })
            for (const route of ROUTE_LIST) {
              const label = `${tag} ${route}`
              try {
                if (route === ROUTE_LIST[0]) await waitForRoute(page, route)
                else await goRoute(page, route)
                report(label, await runAxe(page), { theme, lang, skin })
              } catch (err) {
                bad++
                failures.push({
                  label,
                  id: 'error',
                  node: String(err instanceof Error ? err.message : err)
                })
                console.log(`FAIL ${label}: ${err instanceof Error ? err.message : err}`)
              }
            }
          } catch (err) {
            bad++
            console.log(`FAIL ${tag}: ${err instanceof Error ? err.message : err}`)
          } finally {
            await run?.close()
          }
          if (STATES && BUILT.includes(skin))
            for (const st of STATES_LIST) {
              if (st.only && !st.only.includes(skin)) continue
              const label = `${tag} state:${st.name}`
              let r2
              try {
                r2 = await launchApp(dir, {
                  hash: startHash({ route: st.route, lang, theme, skin, extra: st.extra })
                })
                const { page } = r2
                await page.setViewportSize({ width: st.width?.[skin] ?? 1280, height: 800 })
                await page.emulateMedia({ colorScheme: theme, reducedMotion: motion })
                await waitForRoute(page, st.route)
                if (st.tier) {
                  await page.evaluate((t) => {
                    document.documentElement.dataset.tier = t
                  }, st.tier)
                  await page.waitForTimeout(200)
                }
                for (const sel of st.click ?? []) {
                  const el = page.locator(sel).first()
                  if ((await el.count()) > 0) {
                    await el.click({ timeout: 5000 })
                    break
                  }
                }
                if (st.wait) await page.waitForSelector(st.wait, { timeout: 5000 })
                await page.waitForTimeout(400)
                report(label, await runAxe(page), { theme, lang, skin })
              } catch (err) {
                bad++
                failures.push({
                  label,
                  id: 'error',
                  node: String(err instanceof Error ? err.message : err)
                })
                console.log(`FAIL ${label}: ${err instanceof Error ? err.message : err}`)
              } finally {
                await r2?.close()
              }
            }
        }
} finally {
  if (dir) removeIso(dir)
}
const low = incompletes.filter((i) => i.palette && i.palette.ratio < i.palette.need)
const transparent = incompletes.filter((i) => i.transparent)
const unresolved = incompletes.filter((i) => !i.palette && !i.transparent)
console.log(
  `\naxe incomplete (not failures): ${incompletes.length}; palette ratio meets the need: ${incompletes.length - low.length - unresolved.length - transparent.length}; transparent overlay text: ${transparent.length}; below the need: ${low.length}; no solid backing found: ${unresolved.length}`
)
for (const i of low) console.log(`  INCOMPLETE-LOW ${i.line}`)
for (const i of unresolved.slice(0, 40)) console.log(`  INCOMPLETE-UNRESOLVED ${i.line}`)
if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ failures, incompletes }, null, 2))
console.log(bad === 0 ? 'axe: 0 violations' : `axe: ${bad} failing`)
process.exit(bad === 0 ? 0 : 1)
