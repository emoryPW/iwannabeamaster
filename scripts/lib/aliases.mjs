// The single source of path aliases. electron.vite.config.mts, vitest.config.mts and
// scripts/lib/load-ts.mjs import it; the tsconfig `paths` mirror it (tests/smoke.test.ts compares).
// It also holds the build-constant computation (PLAN 4.7) so both configs agree.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

// Bundled into the temporary config file by electron-vite, import.meta.dirname may not be
// scripts/lib, so climb to the directory that holds this file.
function findRoot() {
  let dir = import.meta.dirname
  while (!existsSync(resolve(dir, 'scripts/lib/aliases.mjs'))) {
    const parent = dirname(dir)
    if (parent === dir) throw new Error('repository root not found')
    dir = parent
  }
  return dir
}

export const root = findRoot()

/** @type {Record<string, string>} alias -> repo-relative directory */
export const aliasPaths = {
  '@shared': 'src/shared',
  '@core': 'src/core',
  '@main': 'src/main',
  '@renderer': 'src/renderer/src'
}

/** @type {Record<string, string>} alias -> absolute directory (for vite) */
export const aliases = Object.fromEntries(
  Object.entries(aliasPaths).map(([name, dir]) => [name, resolve(root, dir)])
)

/**
 * Vite `define` values (JSON-encoded) for __EDITION__, __RELEASE__, __STEAM_APP_ID__, __APP_VERSION__.
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {Record<string, string>}
 */
export function buildDefines(env = process.env) {
  const edition = env.IWBAM_EDITION ?? 'full'
  if (edition !== 'full' && edition !== 'demo') throw new Error(`IWBAM_EDITION must be full|demo`)
  const release = env.IWBAM_RELEASE === '1'
  const ids = JSON.parse(readFileSync(resolve(root, 'steam/app-ids.json'), 'utf8'))
  const override = env.IWBAM_STEAM_APP_ID ? Number(env.IWBAM_STEAM_APP_ID) : undefined
  const appId = release ? ids[edition] : (override ?? ids.dev)
  const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
  return {
    __EDITION__: JSON.stringify(edition),
    __RELEASE__: JSON.stringify(release),
    __STEAM_APP_ID__: JSON.stringify(appId),
    __APP_VERSION__: JSON.stringify(pkg.version)
  }
}
