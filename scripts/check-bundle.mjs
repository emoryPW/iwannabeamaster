// npm run check:bundle [-- <dir>] [-- --release]   (PLAN 11.2, 4.7, 7.3)
// Scans the build output (default out/, and dist/ when a packaged app exists) for things that must never ship.
// Release mode (IWBAM_RELEASE=1 or --release) additionally demands that no sentinel string survives and that the
// release App ID is neither 0 nor 480; a non-release build must still carry its sentinels (proves the guard works).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { builtinModules } from 'node:module'
import { join, relative, resolve } from 'node:path'
import { root } from './lib/aliases.mjs'

const argv = process.argv.slice(2).filter((a) => a !== '--')
const release = process.env.IWBAM_RELEASE === '1' || argv.includes('--release')
const dirArg = argv.find((a) => !a.startsWith('--'))
const outDir = resolve(root, dirArg ?? 'out')

// Tokens are built from fragments so this file never contains them itself (ACH-05, PLAN 7.3).
const FORBIDDEN = [
  ['reset', 'All'],
  ['achievement', '.clear'],
  ['clear', 'Achievement']
].map((p) => p.join(''))
const SENTINEL = ['iwbam', 'sentinel'].join('-')
const BANNED_FILES = ['steam_appid.txt']
const BANNED_PACKAGES = ['electron-updater']
const ALLOWED_EXTERNAL = new Set(['electron', 'steamworks.js'])
const builtins = new Set(builtinModules.flatMap((m) => [m, `node:${m}`]))

const problems = []
const fail = (msg) => problems.push(msg)

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}

if (!existsSync(outDir) || !statSync(outDir).isDirectory()) {
  console.error(`check:bundle: ${outDir} does not exist (run npm run build first)`)
  process.exit(1)
}

const files = walk(outDir)
const scripts = files.filter((f) => /\.(c|m)?js$/.test(f))
const rel = (f) => relative(root, f).replaceAll('\\', '/')
let sentinelHits = 0
for (const f of files) {
  const base = f.split(/[\\/]/).at(-1)
  if (BANNED_FILES.includes(base)) fail(`${rel(f)}: must not ship`)
}
for (const f of scripts) {
  const text = readFileSync(f, 'utf8')
  for (const token of FORBIDDEN) if (text.includes(token)) fail(`${rel(f)}: contains ${token}`)
  for (const pkg of BANNED_PACKAGES) if (text.includes(pkg)) fail(`${rel(f)}: references ${pkg}`)
  if (text.includes(SENTINEL)) sentinelHits++
  // Externals: only the main process and preload may require; the renderer must be self-contained.
  if (/^(main|preload)[\\/]/.test(relative(outDir, f))) {
    const specs = [
      ...text.matchAll(/\brequire\(\s*["']([^"']+)["']\s*\)/g),
      ...text.matchAll(/\bfrom\s*["']([^"']+)["']/g)
    ].map((m) => m[1])
    for (const spec of specs) {
      if (spec.startsWith('.') || spec.startsWith('/') || builtins.has(spec)) continue
      if (!ALLOWED_EXTERNAL.has(spec))
        fail(`${rel(f)}: external import "${spec}" (only steamworks.js is allowed)`)
    }
  }
}

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
for (const name of BANNED_PACKAGES) {
  if (pkg.dependencies?.[name] || pkg.devDependencies?.[name]) fail(`package.json lists ${name}`)
}
if (existsSync(join(root, 'steam_appid.txt'))) fail('steam_appid.txt in the repository root')

if (release) {
  if (sentinelHits > 0)
    fail(`release build still contains ${sentinelHits} file(s) with ${SENTINEL}`)
  const ids = JSON.parse(readFileSync(join(root, 'steam/app-ids.json'), 'utf8'))
  const edition = process.env.IWBAM_EDITION ?? 'full'
  const id = ids[edition]
  if (!Number.isInteger(id) || id === 0 || id === 480) {
    fail(
      `release App ID for edition ${edition} is ${id}: set steam/app-ids.json to the real App ID`
    )
  }
} else if (sentinelHits === 0) {
  fail(`non-release build has no ${SENTINEL} string: the sentinel guard cannot be verified`)
}

if (problems.length > 0) {
  console.error(`check:bundle FAILED (${release ? 'release' : 'non-release'}, ${rel(outDir)})`)
  for (const p of problems) console.error(`  - ${p}`)
  process.exit(1)
}
console.log(
  `check:bundle ok (${release ? 'release' : 'non-release'}): ${scripts.length} scripts, ${sentinelHits} with sentinels`
)
