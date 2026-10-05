// node scripts/release/render-vdf.mjs [--branch <name>] [--desc <text>]
// Renders steam/*.vdf.tmpl into dist-steam/vdf/ for steamcmd (PLAN 11.4). Prints the app_build.vdf path.
// Env: STEAM_DEPOT_WIN and STEAM_DEPOT_MAC override the depot ids (default App ID + 1 and + 2),
// STEAM_BRANCH is the default branch (beta; `default` cannot be set by script).
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..', '..')
const argv = process.argv.slice(2).filter((a) => a !== '--')
const opt = (name, fallback) => {
  const i = argv.indexOf(name)
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback
}

const ids = JSON.parse(readFileSync(join(root, 'steam/app-ids.json'), 'utf8'))
const appId = Number(process.env.STEAM_APP_ID || ids.full)
if (!Number.isInteger(appId) || appId === 0 || appId === 480) {
  console.error(`render-vdf: App ID ${appId} is a placeholder; set "full" in steam/app-ids.json`)
  process.exit(1)
}
const branch = opt('--branch', process.env.STEAM_BRANCH || 'beta')
if (branch === 'default') {
  console.error(
    'render-vdf: steamcmd cannot set the default branch live; set it in the Steamworks UI'
  )
  process.exit(1)
}
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
let sha = 'nogit'
try {
  sha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root }).toString().trim()
} catch {
  // not a git checkout
}
const out = join(root, 'dist-steam', 'vdf')
mkdirSync(out, { recursive: true })
const values = {
  APP_ID: appId,
  DEPOT_WIN: Number(process.env.STEAM_DEPOT_WIN || appId + 1),
  DEPOT_MAC: Number(process.env.STEAM_DEPOT_MAC || appId + 2),
  DESC: opt('--desc', `v${version}+${sha}`),
  BRANCH: branch,
  BUILD_OUTPUT: join(root, 'dist-steam', 'steamcmd-logs'),
  VDF_DIR: out,
  CONTENT_WIN: join(root, 'dist', 'win-unpacked'),
  CONTENT_MAC: join(root, 'dist', 'mac-universal')
}
for (const name of ['app_build', 'depot_build_win', 'depot_build_mac']) {
  const text = readFileSync(join(root, 'steam', `${name}.vdf.tmpl`), 'utf8').replace(
    /\{\{(\w+)\}\}/g,
    (_, key) => {
      if (!(key in values)) throw new Error(`unknown placeholder ${key} in ${name}`)
      return String(values[key]).replaceAll('\\', '/')
    }
  )
  writeFileSync(join(out, `${name}.vdf`), text)
}
console.log(join(out, 'app_build.vdf'))
