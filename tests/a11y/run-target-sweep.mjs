/* global process, console, document, window, getComputedStyle, SVGElement, axe */
// node tests/a11y/run-target-sweep.mjs [--routes a,b] [--langs en,zh-CN] [--dprs 1,1.25,1.5]
//   [--scales 80,100] [--skin pixel|ukiyoe|danqing|tabletop|card-album] [--no-states] [--json <file>]
// SKN-16 real-Chromium target sweep (WCAG 2.5.8): at deviceScaleFactor 1, 1.25 and 1.5 with the UI-scale
// presets 80 and 100 %, every visible a, button, input, select, textarea and [role=tab|switch|gridcell|
// radio|menuitem|checkbox|button] that is not an inline link inside a sentence measures at least 24 x 24
// CSS px, or no other target lies within 24 CSS px of it (the spacing exception: a 24 px circle centred on
// the undersized target meets no other target and no other undersized target's circle). axe `target-size`
// runs on every page as a cross-check. A keyboard pass (25 Tab stops per page) checks the focus ring: a
// visible outline of at least 2 CSS px (WCAG 2.4.13) in cyan, or a cyan box-shadow ring. The first launch also
// runs the reduce-motion matrix: with prefers-reduced-motion: reduce no CSS animation or transition may be
// running on any route (idle, no click), and the count with no-preference is printed for the record.
// The grain engine picks m = clamp(round(S * R), 1, 4) and --ui-scale = m / R; the sweep forces the same
// m through the demo hash (`grain=m`) because the demo world has no preference bridge. Combinations that
// give the same R and m share one launch.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { root } from '../../scripts/lib/aliases.mjs'
import { buildIso, removeIso } from '../../scripts/lib/build-iso.mjs'
import { ROUTES, flag, goRoute, launchApp, listArg, startHash, waitForRoute } from './lib/app.mjs'

const ROUTE_LIST = listArg('routes', ROUTES)
const LANGS = listArg('langs', ['en', 'zh-CN'])
const DPRS = listArg('dprs', ['1', '1.25', '1.5']).map(Number)
const SCALES = listArg('scales', ['80', '100']).map(Number)
const STATES = !flag('no-states') && listArg('routes', null) === null
const SKIN = listArg('skin', ['pixel'])[0]
if (!['pixel', 'ukiyoe', 'danqing', 'tabletop', 'card-album'].includes(SKIN)) {
  console.log(
    `unknown or unbuilt skin "${SKIN}" (built: pixel, ukiyoe, danqing, tabletop, card-album)`
  )
  process.exit(2)
}
// Pixel and card-album are dark skins (cyan or gold focus ring); ukiyoe, danqing and tabletop are light (any colour, 2 px).
const THEME = SKIN === 'ukiyoe' || SKIN === 'danqing' || SKIN === 'tabletop' ? 'light' : 'dark'
const jsonOut = listArg('json', [null])[0]
const axeSource = readFileSync(join(root, 'node_modules/axe-core/axe.min.js'), 'utf8')

const grainM = (R, S) => Math.max(1, Math.min(4, Math.round((S / 100) * R)))

/** Launch plan: one entry per distinct (R, m), listing the presets it stands for. */
const PLAN = []
for (const R of DPRS)
  for (const S of SCALES) {
    const m = grainM(R, S)
    const hit = PLAN.find((p) => p.R === R && p.m === m)
    if (hit) hit.presets.push(S)
    else PLAN.push({ R, m, presets: [S] })
  }

const STATE_LIST = [
  {
    name: 'hud-more',
    route: 'home',
    tier: 'medium',
    width: { ukiyoe: 1000, danqing: 1000, tabletop: 1000, 'card-album': 1000 },
    click: '[data-testid=hud-more]',
    wait: '[data-testid=hud-more-panel]'
  },
  {
    name: 'bar-options',
    route: 'home',
    tier: 'compact',
    only: ['pixel'],
    click: '[aria-controls=bar-options-panel]',
    wait: '#bar-options-panel'
  },
  {
    name: 'manual-entry',
    route: 'log',
    click: '[data-testid=manual-entry-open] >> nth=0',
    wait: '[role=dialog]'
  },
  { name: 'wall-flame', route: 'achievements', click: '[data-testid=inv-tab-flame]' },
  { name: 'wall-list', route: 'achievements', click: '[data-testid=inv-view-list]' },
  { name: 'mastery-graph', route: 'mastery/demo-m1', click: '[role=tab] >> nth=1' }
]

/** In-page: measures every target and returns the undersized ones that fail the spacing exception. */
function sweepInPage() {
  const SEL =
    'a[href], button, input:not([type=hidden]), select, textarea, [role=tab], [role=switch], [role=gridcell][tabindex], [role=radio], [role=menuitem], [role=checkbox], [role=button], [role=treeitem]'
  const MIN = 24
  const EPS = 0.01
  const describe = (el) => {
    const id = el.getAttribute('data-testid')
    if (id) return `[data-testid=${id}]`
    const cls = (el.getAttribute('class') ?? '')
      .split(/\s+/)
      .filter((c) => c.startsWith('pq-'))
      .slice(0, 2)
    return `${el.tagName.toLowerCase()}${cls.length ? `.${cls.join('.')}` : ''}${el.getAttribute('role') ? `[role=${el.getAttribute('role')}]` : ''}`
  }
  const visible = (el) => {
    const r = el.getBoundingClientRect()
    // 1 x 1 clipped boxes are visually hidden until focused (the skip link): not targets on screen.
    if (r.width <= 1.5 || r.height <= 1.5) return false
    const cs = getComputedStyle(el)
    if (cs.visibility === 'hidden' || cs.display === 'none' || cs.pointerEvents === 'none')
      return false
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false
    for (let e = el; e; e = e.parentElement) {
      if (e.getAttribute('aria-hidden') === 'true' || e.hasAttribute('inert')) return false
      if (e.classList.contains('sr-only')) return false
    }
    // Off-screen skip link: not on screen until focused.
    if (r.right <= 0 || r.bottom <= 0) return false
    return true
  }
  /** An inline link inside a sentence: a link whose block has other text around it. */
  const inlineLink = (el) => {
    if (el.tagName !== 'A') return false
    if (getComputedStyle(el).display !== 'inline') return false
    const block = el.closest('p, li, dd, td, span, div')
    const around = (block?.textContent ?? '').replace(el.textContent ?? '', '').trim()
    return around.length > 8
  }
  const all = [...document.querySelectorAll(SEL)].filter(visible).filter((el) => !inlineLink(el))
  // A target scrolled out of its clipping ancestor (overflow) is not on screen.
  const clipped = (el) => {
    const r = el.getBoundingClientRect()
    for (let p = el.parentElement; p; p = p.parentElement) {
      const o = getComputedStyle(p)
      if (/(auto|scroll|hidden|clip)/.test(o.overflowX + o.overflowY)) {
        const b = p.getBoundingClientRect()
        if (
          r.bottom <= b.top + 0.5 ||
          r.top >= b.bottom - 0.5 ||
          r.right <= b.left + 0.5 ||
          r.left >= b.right - 0.5
        )
          return true
      }
    }
    return false
  }
  const items = all
    .filter((el) => !clipped(el))
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
  const small = (t) => t.r.width < MIN - EPS || t.r.height < MIN - EPS
  const cx = (t) => t.r.left + t.r.width / 2
  const cy = (t) => t.r.top + t.r.height / 2
  const related = (a, b) => a.el.contains(b.el) || b.el.contains(a.el)
  const out = []
  for (const t of items.filter(small)) {
    let why = null
    for (const o of items) {
      if (o === t || related(t, o)) continue
      if (small(o)) {
        const d = Math.hypot(cx(t) - cx(o), cy(t) - cy(o))
        if (d < MIN - EPS) {
          why = `circle meets the circle of ${describe(o.el)} (${d.toFixed(1)} px apart)`
          break
        }
      } else {
        // circle (radius 12 around the centre) against the other's rectangle
        const nx = Math.max(o.r.left, Math.min(cx(t), o.r.right))
        const ny = Math.max(o.r.top, Math.min(cy(t), o.r.bottom))
        const d = Math.hypot(cx(t) - nx, cy(t) - ny)
        if (d < MIN / 2 - EPS) {
          why = `circle meets ${describe(o.el)} (${d.toFixed(1)} px from its box)`
          break
        }
      }
    }
    if (why)
      out.push({
        sel: describe(t.el),
        size: `${t.r.width.toFixed(1)}x${t.r.height.toFixed(1)}`,
        why
      })
  }
  const root = document.documentElement
  return {
    total: items.length,
    undersized: items.filter(small).length,
    fails: out,
    ctx: {
      dpr: window.devicePixelRatio,
      uiScale: root.style.getPropertyValue('--ui-scale'),
      tier: root.dataset.tier ?? null,
      lang: root.lang
    }
  }
}

async function axeTargetSize(page) {
  await page.evaluate(axeSource)
  return page.evaluate(async () => {
    const r = await axe.run(document, { runOnly: { type: 'rule', values: ['target-size'] } })
    return {
      violations: r.violations.flatMap((v) =>
        v.nodes.map((n) => `${n.target.join(' ')} :: ${(n.any[0]?.message ?? '').slice(0, 140)}`)
      ),
      incomplete: r.incomplete.reduce((s, v) => s + v.nodes.length, 0)
    }
  })
}

/** Tabs through the page and reports stops whose focus indicator is missing, thin or not cyan. */
async function focusRingFails(page, anyColour) {
  await page.evaluate(() => {
    document.activeElement?.blur?.()
    document.body.focus()
  })
  const fails = []
  const seen = new Set()
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab')
    const r = await page.evaluate((anyColour) => {
      const el = document.activeElement
      if (!el || el === document.body) return null
      // SVG tree nodes draw their own ring (GRF tests); only HTML controls use the CSS outline.
      if (el instanceof SVGElement) return null
      const cs = getComputedStyle(el)
      const id = el.getAttribute('data-testid')
      const sel = id
        ? `[data-testid=${id}]`
        : `${el.tagName.toLowerCase()}.${(el.getAttribute('class') ?? '').split(/\s+/).slice(0, 2).join('.')}`
      const cyan = (c) => anyColour || /rgb\(115, 239, 247\)/.test(c)
      const ow = parseFloat(cs.outlineWidth)
      const outline = cs.outlineStyle !== 'none' && ow >= 2 && cyan(cs.outlineColor)
      const shadow = cyan(cs.boxShadow)
      return { sel, outline, shadow, ow, os: cs.outlineStyle, oc: cs.outlineColor }
    }, anyColour)
    if (!r || seen.has(r.sel)) continue
    seen.add(r.sel)
    if (!r.outline && !r.shadow)
      fails.push(`${r.sel} (outline ${r.os} ${r.ow}px ${r.oc}, no cyan shadow)`)
  }
  return fails
}

let bad = 0
const failures = []
let measured = 0
let firstRun = null
let dir
try {
  dir = await buildIso()
  for (const { R, m, presets } of PLAN)
    for (const lang of LANGS) {
      const tag = `R=${R} m=${m} (presets ${presets.join('/')}%) ${lang}`
      let run
      try {
        run = await launchApp(dir, {
          dpr: R,
          hash: startHash({
            route: ROUTE_LIST[0],
            lang,
            theme: THEME,
            skin: SKIN,
            extra: `&grain=${m}`
          })
        })
        const { page } = run
        firstRun ??= run
        await page.emulateMedia({ colorScheme: THEME, reducedMotion: 'reduce' })
        if (run === firstRun) {
          const running = () =>
            page.evaluate(() =>
              document
                .getAnimations()
                .filter((a) => a.playState === 'running')
                .map(
                  (a) =>
                    `${a.effect?.target?.getAttribute?.('class') ?? a.effect?.target?.tagName ?? '?'}:${a.animationName ?? a.transitionProperty ?? ''}`
                )
            )
          for (const mode of ['reduce', 'no-preference']) {
            await page.emulateMedia({ colorScheme: THEME, reducedMotion: mode })
            for (const route of ROUTE_LIST) {
              try {
                await goRoute(page, route)
              } catch {
                continue
              }
              const list = await running()
              if (mode === 'no-preference')
                console.log(
                  `info ${tag} ${route}: ${list.length} animations running with no-preference`
                )
              else if (list.length > 0) {
                bad++
                failures.push({
                  label: `${tag} ${route}`,
                  sel: list.slice(0, 5).join(', '),
                  kind: 'motion'
                })
                console.log(
                  `FAIL ${tag} ${route}: ${list.length} animations running under reduce: ${list.slice(0, 5).join(', ')}`
                )
              } else console.log(`ok   ${tag} ${route}: no animation running under reduce`)
            }
          }
          await page.emulateMedia({ colorScheme: THEME, reducedMotion: 'reduce' })
          await goRoute(page, ROUTE_LIST[0])
        }
        // Measure the settled ring, not a frame of a colour transition (the sweep reads computed styles).
        await page.addStyleTag({
          content:
            '*, *::before, *::after { transition: none !important; animation: none !important; }'
        })
        const check = async (label) => {
          const res = await page.evaluate(sweepInPage)
          const ax = await axeTargetSize(page)
          measured++
          const ring = await focusRingFails(page, SKIN !== 'pixel')
          for (const f of ring) {
            bad++
            failures.push({ label, sel: f, kind: 'focus' })
            console.log(`FAIL ${label}: focus ring ${f}`)
          }
          const header = `${label} [dpr ${res.ctx.dpr}, --ui-scale ${res.ctx.uiScale}, tier ${res.ctx.tier}] targets ${res.total}, undersized ${res.undersized}`
          if (res.fails.length === 0 && ax.violations.length === 0)
            console.log(`ok   ${header}, axe target-size incomplete ${ax.incomplete}`)
          for (const f of res.fails) {
            bad++
            failures.push({ label, ...f, kind: 'sweep' })
            console.log(`FAIL ${header}: ${f.sel} ${f.size} ${f.why}`)
          }
          for (const v of ax.violations) {
            bad++
            failures.push({ label, sel: v, kind: 'axe' })
            console.log(`FAIL ${label}: axe target-size ${v}`)
          }
        }
        for (const route of ROUTE_LIST) {
          const label = `${tag} ${route}`
          try {
            if (route === ROUTE_LIST[0]) await waitForRoute(page, route)
            else await goRoute(page, route)
            await check(label)
          } catch (err) {
            bad++
            console.log(`FAIL ${label}: ${err instanceof Error ? err.message : err}`)
          }
        }
        if (STATES)
          for (const st of STATE_LIST) {
            if (st.only && !st.only.includes(SKIN)) continue
            const label = `${tag} state:${st.name}`
            const w = st.width?.[SKIN]
            try {
              if (w) await page.setViewportSize({ width: w, height: 800 })
              await goRoute(page, st.route)
              if (st.tier) {
                await page.evaluate((t) => {
                  document.documentElement.dataset.tier = t
                }, st.tier)
                await page.waitForTimeout(200)
              }
              await page.locator(st.click).first().click({ timeout: 5000 })
              if (st.wait) await page.waitForSelector(st.wait, { timeout: 5000 })
              await page.waitForTimeout(300)
              await check(label)
              await page.keyboard.press('Escape')
              await page.evaluate(() => {
                delete document.documentElement.dataset.tier
              })
              if (w) await page.setViewportSize({ width: 1280, height: 800 })
            } catch (err) {
              bad++
              console.log(`FAIL ${label}: ${err instanceof Error ? err.message : err}`)
            }
          }
      } catch (err) {
        bad++
        console.log(`FAIL ${tag}: ${err instanceof Error ? err.message : err}`)
      } finally {
        await run?.close()
      }
    }
} finally {
  if (dir) removeIso(dir)
}
if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ failures }, null, 2))
console.log(
  bad === 0
    ? `target sweep: ${measured} pages, 0 failures`
    : `target sweep: ${bad} failing over ${measured} pages`
)
process.exit(bad === 0 ? 0 : 1)
