// Port the pixel page layout CSS to another smooth skin (skins v3, BUILD-PLAN.md "Page CSS port").
// Usage: node scripts/port-page-css.mjs --skin <id> [--out <dir>] [--config <file.json>] [--check]
//   Reads src/renderer/src/skins/pixel/css/{page-*.css, quest-row.css, empty.css} and writes, per skin, into
//   --out (default src/renderer/src/skins/<id>/css):
//     page-<name>.css   the pixel rules with html[data-skin] switched, tier selectors mapped, classes renamed
//     page-0-tokens.css the palette alias file (--px and the pixel palette names mapped onto the skin tokens)
//     page-z-spacing.css (only when the config has `spacing`) a last-in-order gap override
//   --check exits 1 when the files in --out differ from the generated ones (nothing is written).
// Skins ship a preset (PRESETS below) or pass --config with the same shape. Needs only postcss and prettier, both
// already in node_modules (vite and the repo's formatter). No npm script; deterministic.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import postcss from 'postcss'
import { format, resolveConfig } from 'prettier'
import { root } from './lib/aliases.mjs'

/**
 * Config shape (all fields required unless marked):
 *  skin          skin id, the value of html[data-skin]
 *  label         display name used in the header comment of each file
 *  shellClass    the skin shell's root class; a tier maps to `.<shellClass>--<suffix>`
 *  tiers         pixel tier name -> class suffix. A pixel tier not listed here is dropped: a selector that needs it is
 *                removed, and a rule left without selectors is removed (the skin has no such tier).
 *  classRenames  pixel class -> skin class, matched as a whole name or as a prefix before `-` (pq-window also
 *                renames pq-window-body).
 *  dropDecls     declaration properties removed everywhere (a smooth skin has no `image-rendering: pixelated`)
 *  skip          page names (page-<name>.css) not ported (the skin styles them itself)
 *  extra         pixel css file -> output file, for the files that are not page-*.css
 *  tokens        custom properties of the alias file (html[data-skin] block); '--px' sizes every calc(N * var(--px))
 *  tokensComment header comment of the alias file
 *  spacing       (optional) { comment, gap, selectors } gap override for stacked windows; selectors without the
 *                html[data-skin] prefix
 */
export const PRESETS = {
  ukiyoe: {
    skin: 'ukiyoe',
    label: 'Ukiyo-e',
    shellClass: 'uk-shell',
    tiers: { full: 'full', medium: 'medium' },
    classRenames: { 'pq-window': 'uk-window', 'pq-title': 'uk-title' },
    dropDecls: ['image-rendering'],
    skip: ['achievements', 'achievements-badges'],
    extra: { 'quest-row.css': 'page-quest-row.css', 'empty.css': 'page-empty.css' },
    tokens: {
      '--px': '2px',
      '--tpx': '1px',
      '--font-text': 'var(--font-sans)',
      '--font-display': 'var(--font-head)',
      '--pq-font-head': 'var(--font-head)',
      '--deep': 'var(--washi-inset)',
      '--track': 'var(--washi-inset)',
      '--panel': 'var(--washi-window)',
      '--band': 'var(--washi-window)',
      '--band-hi': '#ffffff',
      '--band-pressed': 'var(--washi-inset)',
      '--cyan': 'var(--shu-deep)',
      '--lime': 'var(--matsu)',
      '--rose': 'var(--shu-deep)',
      '--pq-cyan': 'var(--shu-deep)',
      '--pq-white': 'var(--sumi)',
      '--pq-yellow': 'var(--ochre)',
      '--pq-gold': 'var(--ochre)',
      '--pq-silver': 'var(--line)',
      '--pq-void': 'var(--sumi)',
      '--pq-ink-soft': 'var(--sumi-soft)',
      '--pq-slate': 'var(--sumi-soft)',
      '--pq-panel-sunken': 'var(--washi-inset)',
      '--pq-ui-hi': '#ffffff'
    },
    spacing: {
      comment:
        "Ukiyo-e page spacing: a titled window's title tab overhangs its top edge by 11 px, so windows that stack on a page\n   keep a gap of at least 16 px (the ported pixel gaps were 8 px). Last in file order, so it wins over page-*.css.",
      gap: '16px',
      selectors: [
        '.pq-plan',
        '.pq-plan-group',
        '.pq-lg',
        "[data-testid='page-benchmarks']",
        '.pq-bm-list',
        '.pq-ab-page',
        '.pq-mastery',
        '.pq-mastery-top',
        '.pq-mastery-work',
        '.pq-res',
        '.pq-st-page',
        '.pq-set',
        '.pq-set-body',
        '.pq-onb-form'
      ]
    },
    tokensComment:
      'Ukiyo-e page layer: the page stylesheets (page-*.css) were ported from the pixel layout rules (same host class\n   hooks: pq-home, pq-lg, pq-set ...). They size in `var(--px)` and read a few pixel palette names; this file maps\n   them onto the washi palette. Non-gated custom properties (tokens.css holds only the SKN-12 blocks).'
  }
}

const pixelCss = resolve(root, 'src/renderer/src/skins/pixel/css')

/** Escape for a RegExp. */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Map one selector. Returns the new selector or null when the selector must be dropped.
 * @param {string} sel one selector (no top-level comma)
 * @param {object} cfg preset
 * @param {string[]} warnings collects forms it cannot map
 */
export function mapSelector(sel, cfg, warnings = []) {
  let s = sel
  const head = `html\\[data-skin=['"]pixel['"]\\]`
  const newHead = `html[data-skin='${cfg.skin}']`
  const tierClass = (t) => (t in cfg.tiers ? `.${cfg.shellClass}--${cfg.tiers[t]}` : null)

  // html[data-skin='pixel']:is([data-tier='a'], [data-tier='b'])
  s = s.replace(
    new RegExp(`${head}:is\\(((?:\\s*\\[data-tier=['"][a-z]+['"]\\]\\s*,?)+)\\)`),
    (_, list) => {
      const tiers = [...list.matchAll(/data-tier=['"]([a-z]+)['"]/g)].map((m) => m[1])
      const mapped = tiers.map(tierClass).filter(Boolean)
      if (mapped.length === 0) return '\u0000DROP'
      return `${newHead} ${mapped.length === 1 ? mapped[0] : `:is(${mapped.join(', ')})`}`
    }
  )
  // html[data-skin='pixel'][data-tier='a']
  s = s.replace(new RegExp(`${head}\\[data-tier=['"]([a-z]+)['"]\\]`), (_, t) => {
    const c = tierClass(t)
    return c ? `${newHead} ${c}` : '\u0000DROP'
  })
  // html[data-skin='pixel'][data-tier]  (any tier)
  s = s.replace(new RegExp(`${head}\\[data-tier\\]`), newHead)
  if (s.includes('\u0000DROP')) return null
  if (/data-tier/.test(s)) {
    warnings.push(`unsupported tier selector dropped: ${sel.trim()}`)
    return null
  }
  s = s.replace(new RegExp(head, 'g'), newHead)
  for (const [from, to] of Object.entries(cfg.classRenames)) {
    s = s.replace(new RegExp(`\\.${esc(from)}(?![A-Za-z0-9_])`, 'g'), `.${to}`)
  }
  return s
}

/**
 * Port one pixel stylesheet.
 * @param {string} css pixel source
 * @param {object} cfg preset
 * @param {string[]} warnings
 * @returns {string | null} the unformatted ported css, or null when nothing is left
 */
export function portCss(css, cfg, warnings = []) {
  const ast = postcss.parse(css)
  let first = true
  ast.walk((node) => {
    if (node.type === 'comment' && first && node.parent === ast) {
      first = false
      node.text = node.text.replace(/^Pixel Quest HD:/, `${cfg.label} (ported from pixel layout):`)
    }
  })
  ast.walkDecls((d) => {
    if (cfg.dropDecls?.includes(d.prop)) d.remove()
  })
  ast.walkRules((rule) => {
    const sels = rule.selectors.map((s) => mapSelector(s, cfg, warnings)).filter((s) => s !== null)
    if (sels.length === 0 || rule.nodes.every((n) => n.type === 'comment')) rule.remove()
    else rule.selectors = sels
  })
  // Remove containers left empty, innermost first.
  const prune = (container) => {
    container.each((n) => {
      if (n.nodes) {
        prune(n)
        if (n.nodes.every((c) => c.type === 'comment') && n.type !== 'root') n.remove()
      }
    })
  }
  prune(ast)
  const hasRule = (() => {
    let found = false
    ast.walkDecls(() => (found = true))
    return found
  })()
  return hasRule ? ast.toString() : null
}

/** The alias token file for a skin. */
export function tokensCss(cfg) {
  const decls = Object.entries(cfg.tokens)
    .map(([k, v]) => `    ${k}: ${v};`)
    .join('\n')
  return `/* ${cfg.tokensComment} */\n@layer skin {\n  html[data-skin='${cfg.skin}'] {\n${decls}\n  }\n}\n`
}

/** The spacing override file (optional). */
export function spacingCss(cfg) {
  const { comment, gap, selectors } = cfg.spacing
  return `/* ${comment} */\n@layer skin {\n  html[data-skin='${cfg.skin}'] :is(${selectors.join(', ')}) {\n    gap: ${gap};\n  }\n}\n`
}

/** Generate every file: Map of output file name -> formatted css. */
export async function portAll(cfg, srcDir = pixelCss) {
  const out = new Map()
  const warnings = []
  const jobs = []
  for (const f of readdirSync(srcDir).sort()) {
    if (f.startsWith('page-') && f.endsWith('.css')) {
      const name = f.slice(5, -4)
      if (!cfg.skip.includes(name)) jobs.push([f, f])
    } else if (f in cfg.extra) jobs.push([f, cfg.extra[f]])
  }
  const prettierCfg = (await resolveConfig(resolve(root, 'x.css'))) ?? {}
  const fmt = (css) => format(css, { ...prettierCfg, parser: 'css' })
  for (const [src, dst] of jobs) {
    const w = []
    const ported = portCss(readFileSync(join(srcDir, src), 'utf8'), cfg, w)
    warnings.push(...w.map((m) => `${src}: ${m}`))
    if (ported !== null) out.set(dst, await fmt(ported))
  }
  out.set('page-0-tokens.css', await fmt(tokensCss(cfg)))
  if (cfg.spacing) out.set('page-z-spacing.css', await fmt(spacingCss(cfg)))
  return { files: out, warnings }
}

function arg(argv, name) {
  const i = argv.indexOf(name)
  return i >= 0 ? argv[i + 1] : undefined
}

async function main(argv) {
  const configPath = arg(argv, '--config')
  const skin = arg(argv, '--skin')
  const cfg = configPath
    ? JSON.parse(readFileSync(resolve(configPath), 'utf8'))
    : PRESETS[skin ?? '']
  if (!cfg) {
    console.error(
      `usage: node scripts/port-page-css.mjs --skin <${Object.keys(PRESETS).join('|')}> | --config <file.json> [--out <dir>] [--check]`
    )
    return 2
  }
  const outDir = resolve(
    arg(argv, '--out') ?? join(root, 'src/renderer/src/skins', cfg.skin, 'css')
  )
  const { files, warnings } = await portAll(cfg)
  for (const w of warnings) console.warn(`warning: ${w}`)
  if (argv.includes('--check')) {
    const stale = [...files].filter(
      ([n, css]) => !existsSync(join(outDir, n)) || readFileSync(join(outDir, n), 'utf8') !== css
    )
    for (const [n] of stale) console.log(`differs: ${n}`)
    return stale.length ? 1 : 0
  }
  mkdirSync(outDir, { recursive: true })
  for (const [n, css] of files) writeFileSync(join(outDir, n), css)
  console.log(`wrote ${files.size} files to ${outDir}`)
  return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2))
}
