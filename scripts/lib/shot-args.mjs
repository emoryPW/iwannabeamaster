// Pure argument parser for npm run shot.
// Appendix E: hash params and scripted steps.
// The caller passes the ids of SKINS from @shared/skins (shot.mjs loads it with loadTs).

/**
 * @typedef {{ type: 'click', selector: string }
 *   | { type: 'fill', selector: string, text: string }
 *   | { type: 'press', key: string }
 *   | { type: 'wait', ms: number }} Step
 *
 * @typedef {{
 *   route: string,
 *   name: string,
 *   size: string,
 *   width: number,
 *   height: number,
 *   lang: string | undefined,
 *   theme: string | undefined,
 *   skin: string | undefined,
 *   grain: number | undefined,
 *   readable: boolean,
 *   now: string | undefined,
 *   tz: number | undefined,
 *   results: string | undefined,
 *   dpr: number | undefined,
 *   hash: string,
 *   steps: Step[],
 * }} ShotArgs
 */

const VALID_LANGS = ['en', 'zh-CN']
const VALID_THEMES = ['light', 'dark']
const VALID_GRAINS = [1, 2, 3]
const VALID_RESULTS = ['always', 'events', 'never']
const VALID_DPRS = [1, 1.25, 1.5, 2]

/**
 * Parse shot CLI arguments into a structured config.
 * @param {string[]} argv - arguments after `--` (process.argv.slice(2) with bare `--` filtered)
 * @param {readonly string[]} knownSkins - the ids from SKINS
 * @returns {ShotArgs}
 * @throws {Error} on validation failures
 */
export function parseShotArgs(argv, knownSkins) {
  const positional = []
  /** @type {Record<string, string | undefined>} */
  const opts = {}
  const steps = []
  let readable = false

  const args = argv.filter((a) => a !== '--')

  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '--readable') {
      readable = true
    } else if (
      a === '--size' ||
      a === '--lang' ||
      a === '--theme' ||
      a === '--skin' ||
      a === '--grain' ||
      a === '--now' ||
      a === '--tz' ||
      a === '--results' ||
      a === '--dpr'
    ) {
      const key = a.slice(2)
      const val = args[++i]
      if (val === undefined) throw new Error(`Missing value for ${a}`)
      opts[key] = val
    } else if (a === '--click') {
      const sel = args[++i]
      if (sel === undefined) throw new Error('Missing selector for --click')
      steps.push({ type: 'click', selector: sel })
    } else if (a === '--fill') {
      const pair = args[++i]
      if (pair === undefined) throw new Error('Missing selector=text for --fill')
      const eq = pair.lastIndexOf('=')
      if (eq < 1) throw new Error(`--fill value must be selector=text, got: ${pair}`)
      steps.push({ type: 'fill', selector: pair.slice(0, eq), text: pair.slice(eq + 1) })
    } else if (a === '--press') {
      const key = args[++i]
      if (key === undefined) throw new Error('Missing key for --press')
      steps.push({ type: 'press', key })
    } else if (a === '--wait') {
      const ms = args[++i]
      if (ms === undefined) throw new Error('Missing ms for --wait')
      const n = Number(ms)
      if (!Number.isFinite(n) || n < 0)
        throw new Error(`--wait must be a non-negative number, got: ${ms}`)
      steps.push({ type: 'wait', ms: n })
    } else if (a.startsWith('--')) {
      throw new Error(`Unknown flag: ${a}`)
    } else {
      positional.push(a)
    }
  }

  const [route, name] = positional
  if (!route || !name) {
    throw new Error(
      'usage: npm run shot -- <route[?query]> <name> [--size WxH] [--lang en|zh-CN] ' +
        '[--theme light|dark] [--skin <id>] [--grain 1|2|3] [--readable] ' +
        '[--now <ISO>] [--tz <minutes>] [--results always|events|never] ' +
        '[--dpr 1|1.25|1.5|2] [--click <selector>] [--fill <selector>=<text>] ' +
        '[--press <key>] [--wait <ms>]'
    )
  }

  const size = opts.size ?? '1280x800'
  const sizeMatch = /^(\d+)x(\d+)$/.exec(size)
  if (!sizeMatch) throw new Error(`Invalid --size: ${size}; use WxH like 1280x800`)
  const width = Number(sizeMatch[1])
  const height = Number(sizeMatch[2])

  // Validate lang
  if (opts.lang !== undefined && !VALID_LANGS.includes(opts.lang)) {
    throw new Error(`Invalid --lang: ${opts.lang}; must be ${VALID_LANGS.join(' or ')}`)
  }

  // Validate theme
  if (opts.theme !== undefined && !VALID_THEMES.includes(opts.theme)) {
    throw new Error(`Invalid --theme: ${opts.theme}; must be ${VALID_THEMES.join(' or ')}`)
  }

  // Validate skin against knownSkins
  if (opts.skin !== undefined && !knownSkins.includes(opts.skin)) {
    throw new Error(`Unknown skin: ${opts.skin}; known: ${knownSkins.join(', ')}`)
  }

  // Validate grain
  /** @type {number | undefined} */
  let grain
  if (opts.grain !== undefined) {
    grain = Number(opts.grain)
    if (!VALID_GRAINS.includes(grain)) {
      throw new Error(`Invalid --grain: ${opts.grain}; must be 1, 2 or 3`)
    }
  }

  // Validate tz
  /** @type {number | undefined} */
  let tz
  if (opts.tz !== undefined) {
    tz = Number(opts.tz)
    if (!/^-?\d+$/.test(opts.tz.trim()) || !Number.isSafeInteger(tz)) {
      throw new Error(`Invalid --tz: ${opts.tz}; must be an integer (minutes east of UTC)`)
    }
  }

  // Validate now
  if (opts.now !== undefined) {
    const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/
    if (!iso.test(opts.now) || Number.isNaN(Date.parse(opts.now))) {
      throw new Error(
        `Invalid --now: ${opts.now}; must be an ISO instant like 2026-10-05T14:20:00Z`
      )
    }
  }

  // Validate results
  if (opts.results !== undefined && !VALID_RESULTS.includes(opts.results)) {
    throw new Error(`Invalid --results: ${opts.results}; must be ${VALID_RESULTS.join(', ')}`)
  }

  // Validate dpr
  /** @type {number | undefined} */
  let dpr
  if (opts.dpr !== undefined) {
    dpr = Number(opts.dpr)
    if (!VALID_DPRS.includes(dpr)) {
      throw new Error(`Invalid --dpr: ${opts.dpr}; must be 1, 1.25, 1.5 or 2`)
    }
  }

  // Build hash: start from the route, append query params
  let hash = `#/${route.replace(/^[#/]+/, '')}`
  /** @type {Array<[string, string]>} */
  const hashParams = []
  if (opts.lang) hashParams.push(['lang', opts.lang])
  if (opts.theme) hashParams.push(['theme', opts.theme])
  if (opts.skin) hashParams.push(['skin', opts.skin])
  if (grain !== undefined) hashParams.push(['grain', String(grain)])
  if (readable) hashParams.push(['readable', '1'])
  if (opts.now) hashParams.push(['now', opts.now])
  if (tz !== undefined) hashParams.push(['tz', String(tz)])
  if (opts.results) hashParams.push(['results', opts.results])

  for (const [key, val] of hashParams) {
    hash += `${hash.includes('?') ? '&' : '?'}${key}=${encodeURIComponent(val)}`
  }

  return {
    route,
    name,
    size,
    width,
    height,
    lang: opts.lang,
    theme: opts.theme,
    skin: opts.skin,
    grain,
    readable,
    now: opts.now,
    tz,
    results: opts.results,
    dpr,
    hash,
    steps
  }
}
