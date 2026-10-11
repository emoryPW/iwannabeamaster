// node scripts/review-pack.mjs [--set review,extra,store] [--dry-run] [--check]
// Retakes the owner's review pack through scripts/shot-flow.mjs (R10, IMPLEMENTATION 5, card R10):
//   review  docs/release/review/*.png: 13 screens x en and zh-CN at 1280x800 grain 1 (26 PNGs) and four pairs at
//           960x640 (home, mastery, achievements, plan: 8 PNGs), plus docs/release/review/INDEX.md
//   extra   docs/release/review/extra/*.png: the other screens (masteries, log, about), the practice badges
//           (ladder open), one material promotion beat per language and the grain 2 look
//   store   steam/art/store/screenshots/*.png: the 16 store shots at 1920x1080 (docs/release/screenshots.md)
// Everything runs on the renderer demo world (`?demo=1`) with `now` and `tz` pinned, so the language comes from the
// hash and the data never drifts. One isolated build, one Electron launch per flow. The Results screen needs a real
// minute of practice, so each language flow waits about a minute (the whole pack takes about ten minutes).
// --dry-run prints the plan, --check only verifies that every PNG exists, has its size, and is linked from the docs.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
export const root = join(here, '..')
export const REVIEW_DIR = 'docs/release/review'
export const STORE_DIR = 'steam/art/store/screenshots'
export const PINNED = { now: '2026-10-05T14:20:00Z', tz: 0 }
export const LANGS = ['en', 'zh-CN']
export const SETS = ['review', 'extra', 'store']

const TAB = (n) => `[role=tablist] [role=tab]:nth-of-type(${n})`
/** Six arrow presses scroll the Mastery page by about 240 px so the goal-tree tabs sit under the sheet. */
const SCROLL = Array.from({ length: 6 }, () => ({ press: 'ArrowDown' }))

/** The 13 review screens in order: [number, name, route]; 03 to 07 are scripted, see `reviewSteps`. */
export const SCREENS = [
  ['01', 'home'],
  ['02', 'plan'],
  ['03', 'outline'],
  ['04', 'graph'],
  ['05', 'mosaic'],
  ['06', 'timer-running'],
  ['07', 'results'],
  ['08', 'achievements'],
  ['09', 'benchmarks'],
  ['10', 'stats'],
  ['11', 'settings'],
  ['12', 'honest'],
  ['13', 'onboarding']
]
/** The four 960x640 pairs: [name, route]. */
export const SMALL = [
  ['home', 'home?demo=1'],
  ['mastery', 'mastery/demo-m1?demo=1'],
  ['achievements', 'achievements?demo=1'],
  ['plan', 'plan?demo=1']
]
/** The 8 store routes: [file stem, route]; the order of docs/release/screenshots.md. */
export const STORE = [
  ['home', 'home'],
  ['plan', 'plan'],
  ['masteries', 'masteries'],
  ['mastery-demo-m1', 'mastery/demo-m1'],
  ['achievements', 'achievements'],
  ['stats', 'stats'],
  ['benchmarks', 'benchmarks'],
  ['log', 'log']
]

const page = (route, name, wait = 900) => [{ route }, { wait }, { shot: name }]

/** The scripted run of one language through the 13 screens (the timer and Results come last: they change the day). */
export function reviewSteps() {
  return [
    { waitFor: '[data-testid=today-plan]' },
    { wait: 800 },
    { shot: '01-home' },
    ...page('plan', '02-plan'),
    { route: 'mastery/demo-m1' },
    { wait: 1000 },
    { shot: '03-outline' },
    { click: TAB(2) },
    ...SCROLL,
    { wait: 700 },
    { shot: '04-graph' },
    { click: TAB(3) },
    ...SCROLL,
    { wait: 700 },
    { shot: '05-mosaic' },
    ...page('achievements', '08-achievements', 1200),
    ...page('benchmarks', '09-benchmarks'),
    ...page('stats', '10-stats', 1200),
    ...page('settings', '11-settings'),
    // Visiting the honest page unlocks "Read the Fine Print": the toast is part of the shot, then it is closed so it
    // does not cover the onboarding template cards.
    ...page('honest', '12-honest'),
    { click: '[data-testid=achievement-toast] button' },
    { wait: 500 },
    ...page('onboarding', '13-onboarding'),
    { route: 'home' },
    { waitFor: '[data-testid=today-plan]' },
    { click: '[data-testid^=plan-start-]' },
    { wait: 4000 },
    { shot: '06-timer-running' },
    { wait: 58000 },
    { click: '[data-testid=timer-stop]' },
    { waitFor: '[data-testid=results-line], [data-testid=results-screen]' },
    { wait: 1500 },
    { shot: '07-results' }
  ]
}

/**
 * Every flow of the pack and where each shot goes.
 * @param {readonly string[]} sets
 * @returns {{ flows: object[], map: { flow: string, shot: string, dest: string, width: number, height: number, grain: number | null, title: string, lang: string }[] }}
 */
export function buildPlan(sets = SETS) {
  const flows = []
  const map = []
  const add = (flow, shots) => {
    flows.push(flow)
    for (const s of shots) map.push({ flow: flow.name, ...s })
  }
  const [w, h] = [1280, 800]
  if (sets.includes('review')) {
    for (const lang of LANGS) {
      add(
        {
          name: `review-${lang}`,
          route: 'home?demo=1&results=always',
          size: `${w}x${h}`,
          lang,
          steps: reviewSteps()
        },
        SCREENS.map(([n, name]) => ({
          shot: `${n}-${name}`,
          dest: `${REVIEW_DIR}/${lang}-${n}-${name}.png`,
          width: w,
          height: h,
          grain: 1,
          lang,
          title: `${n} ${name}`
        }))
      )
      add(
        {
          name: `small-${lang}`,
          route: 'home?demo=1',
          size: '960x640',
          lang,
          steps: [
            { waitFor: '[data-testid=today-plan]' },
            { wait: 800 },
            { shot: 'home' },
            ...page('mastery/demo-m1', 'mastery', 1000),
            ...page('achievements', 'achievements', 1200),
            ...page('plan', 'plan')
          ]
        },
        SMALL.map(([name]) => ({
          shot: name,
          dest: `${REVIEW_DIR}/${lang}-960-${name}.png`,
          width: 960,
          height: 640,
          grain: 1,
          lang,
          title: `960 ${name}`
        }))
      )
    }
  }
  if (sets.includes('extra')) {
    for (const lang of LANGS) {
      const materialSpec = lang === 'en' ? 'practice-day:5' : 'plan-day:10'
      add(
        {
          name: `extra-${lang}`,
          route: 'masteries?demo=1',
          size: `${w}x${h}`,
          lang,
          steps: [
            { wait: 1200 },
            { shot: '14-masteries' },
            ...page('log', '15-log', 1000),
            ...page('about', '16-about', 1000),
            { route: 'achievements' },
            { wait: 1200 },
            { click: '[data-testid=badge-ladder-toggle]' },
            { wait: 700 },
            { shot: '17-badges-ladder' }
          ]
        },
        [
          ['14-masteries', 'masteries'],
          ['15-log', 'log'],
          ['16-about', 'about'],
          ['17-badges-ladder', 'practice badges, ladder open']
        ].map(([shot, title]) => ({
          shot,
          dest: `${REVIEW_DIR}/extra/${lang}-${shot}.png`,
          width: w,
          height: h,
          grain: 1,
          lang,
          title
        }))
      )
      add(
        {
          name: `promo-${lang}`,
          route: `achievements?demo=1&celebrate=material:${materialSpec}&results=never`,
          size: `${w}x${h}`,
          lang,
          steps: [{ waitFor: '[role=dialog]' }, { wait: 2600 }, { shot: '18-material-promotion' }]
        },
        [
          {
            shot: '18-material-promotion',
            dest: `${REVIEW_DIR}/extra/${lang}-18-material-promotion.png`,
            width: w,
            height: h,
            grain: 1,
            lang,
            title: `material promotion beat (${materialSpec})`
          }
        ]
      )
    }
    add(
      {
        name: 'grain2-en',
        route: 'home?demo=1',
        size: `${w}x${h}`,
        lang: 'en',
        grain: 2,
        steps: [
          { waitFor: '[data-testid=today-plan]' },
          { wait: 800 },
          { shot: 'home' },
          ...page('mastery/demo-m1', 'mastery', 1000),
          ...page('achievements', 'achievements', 1200)
        ]
      },
      ['home', 'mastery', 'achievements'].map((name) => ({
        shot: name,
        dest: `${REVIEW_DIR}/extra/en-grain2-${name}.png`,
        width: w,
        height: h,
        grain: 2,
        lang: 'en',
        title: `${name}, grain 2`
      }))
    )
  }
  if (sets.includes('store')) {
    for (const lang of LANGS) {
      add(
        {
          name: `store-${lang}`,
          route: 'home?demo=1',
          size: '1920x1080',
          lang,
          steps: [
            { waitFor: '[data-testid=today-plan]' },
            { wait: 900 },
            { shot: STORE[0][0] },
            ...STORE.slice(1).flatMap(([stem, route]) => page(route, stem, 1200))
          ]
        },
        STORE.map(([stem]) => ({
          shot: stem,
          dest: `${STORE_DIR}/${lang}-${stem}.png`,
          width: 1920,
          height: 1080,
          grain: 1,
          lang,
          title: `store ${stem}`
        }))
      )
    }
  }
  const withDefaults = flows.map((f) => ({ grain: 1, ...PINNED, ...f }))
  return { flows: withDefaults, map }
}

/** Width and height from a PNG header, or null when the file is not a PNG. */
export function pngSize(file) {
  const b = readFileSync(file)
  if (b.length < 24 || b.readUInt32BE(0) !== 0x89504e47) return null
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
}

/** Markdown for docs/release/review/INDEX.md from the planned map (review and extra sets only). */
export function indexMarkdown(map) {
  const rows = map.filter((m) => m.dest.startsWith(REVIEW_DIR))
  const link = (m) => m.dest.slice(REVIEW_DIR.length + 1)
  const line = (m) =>
    `| [${link(m)}](${link(m)}) | ${m.lang} | ${m.title} | ${m.width}x${m.height} | ${m.grain} |`
  const part = (title, list) =>
    `## ${title}\n\n| File | Language | Shows | Size | Grain |\n| --- | --- | --- | --- | --- |\n${list.map(line).join('\n')}\n`
  const main = rows.filter((m) => !m.dest.includes('/extra/') && !m.dest.includes('-960-'))
  const small = rows.filter((m) => m.dest.includes('-960-'))
  const extra = rows.filter((m) => m.dest.includes('/extra/'))
  return `# Review pack index

Generated by \`node scripts/review-pack.mjs\`; do not edit by hand. Every image is the pixel skin on the renderer demo
world with \`now=${PINNED.now}\` and \`tz=${PINNED.tz}\` pinned, taken through \`scripts/shot-flow.mjs\`.
How to read them is in [../REVIEW.md](../REVIEW.md); what is known to be rough is in
\`docs/design/pixel-quest/KNOWN-GAPS-2026-10-11.zh-CN.md\`.

${part(`The 13 screens (${main.length} images)`, main)}
${part(`Minimum window, 960x640 (${small.length} images)`, small)}
${part(`Extra: other screens, practice badges, the promotion beat, grain 2 (${extra.length} images)`, extra)}`
}

/** Relative `review/...` and `steam/...png` links of a markdown file that point at a missing file. */
export function missingLinks(mdFile, baseDir) {
  const text = readFileSync(mdFile, 'utf8')
  const missing = []
  for (const m of text.matchAll(/\]\(([^)#\s]+\.(?:png|md))\)/g)) {
    if (/^[a-z]+:/.test(m[1])) continue
    if (!existsSync(join(baseDir, m[1]))) missing.push(m[1])
  }
  return missing
}

function parseArgs(argv) {
  const o = { sets: SETS, dry: false, check: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--') continue
    if (a === '--dry-run') o.dry = true
    else if (a === '--check') o.check = true
    else if (a === '--set') {
      o.sets = String(argv[++i]).split(',')
      const bad = o.sets.filter((s) => !SETS.includes(s))
      if (bad.length) throw new Error(`unknown set ${bad[0]}; use ${SETS.join(', ')}`)
    } else throw new Error(`unexpected argument: ${a}`)
  }
  return o
}

function check(map) {
  const problems = []
  for (const m of map) {
    const file = join(root, m.dest)
    if (!existsSync(file)) {
      problems.push(`missing ${m.dest}`)
      continue
    }
    const size = pngSize(file)
    if (!size) problems.push(`not a PNG: ${m.dest}`)
    else if (size.width !== m.width || size.height !== m.height)
      problems.push(`${m.dest} is ${size.width}x${size.height}, wanted ${m.width}x${m.height}`)
  }
  for (const doc of ['docs/release/REVIEW.md', 'docs/release/screenshots.md']) {
    for (const l of missingLinks(join(root, doc), join(root, dirname(doc))))
      problems.push(`${doc} links to a missing file: ${l}`)
  }
  return problems
}

async function main() {
  const o = parseArgs(process.argv.slice(2))
  const { flows, map } = buildPlan(o.sets)
  if (o.check) {
    const problems = check(map)
    for (const p of problems) console.error(`FAIL ${p}`)
    console.log(`${map.length} images checked, ${problems.length} problem(s)`)
    process.exit(problems.length ? 1 : 0)
  }
  if (o.dry) {
    for (const m of map) console.log(`${m.flow}/${m.shot} -> ${m.dest}`)
    console.log(`${map.length} images from ${flows.length} flows`)
    return
  }
  const tmp = mkdtempSync(join(tmpdir(), 'iwbam-review-pack-'))
  try {
    const file = join(tmp, 'flows.json')
    writeFileSync(file, JSON.stringify(flows, null, 1))
    const out = join(tmp, 'out')
    const r = spawnSync(process.execPath, [join(here, 'shot-flow.mjs'), file, '--out', out], {
      cwd: root,
      stdio: 'inherit'
    })
    if (r.status !== 0) throw new Error(`shot-flow.mjs exited with ${r.status}`)
    for (const m of map) {
      const src = join(out, m.flow, `${m.shot}.png`)
      if (!existsSync(src)) throw new Error(`shot-flow did not write ${relative(tmp, src)}`)
      const dest = join(root, m.dest)
      mkdirSync(dirname(dest), { recursive: true })
      copyFileSync(src, dest)
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
  if (o.sets.includes('review') || o.sets.includes('extra')) {
    const full = buildPlan(SETS).map
    writeFileSync(join(root, REVIEW_DIR, 'INDEX.md'), indexMarkdown(full))
  }
  const problems = check(map)
  for (const p of problems) console.error(`FAIL ${p}`)
  console.log(`${map.length} images written, ${problems.length} problem(s)`)
  if (problems.length) process.exit(1)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err)
    process.exit(1)
  })
}
