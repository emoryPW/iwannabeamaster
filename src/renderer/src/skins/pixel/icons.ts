// Pixel icon lookup: resolves an icon name and size to path-run strings.
// Generated icons come from `./icons.generated/*.ts` (build-time rasterisation).
// Hand-drawn icons come from `./sprites/icons.*.ts` (authored by R3d).
// Uses import.meta.glob so Vite tree-shakes unused families.

import type { IconName, IconSize } from '@shared/iconNames'
import { handKeys, toPaths, type ToneMatrix } from '../_kit/icons'

export interface IconRuns {
  outline: string
  hi: string
  base: string
  shade: string
}

// Eagerly load all generated icon modules (they are pure data, no side effects).
// Each module exports one named const of type Record<string, IconRuns>.
const generatedModules = import.meta.glob<Record<string, unknown>>(
  ['./icons.generated/*.ts', '!./icons.generated/*.test.ts'],
  {
    eager: true
  }
)

// Eagerly load all hand-drawn sprite icon modules (authored by R3d). Each export is a
// `Record<'name@size', number matrix>` (tones 0..4), converted to runs with the kit's `toPaths`.
const handModules = import.meta.glob<Record<string, unknown>>(
  ['./sprites/icons.*.ts', '!./sprites/icons.*.test.ts'],
  {
    eager: true
  }
)

// Flatten all entries into one lookup map.
const allIcons: Record<string, IconRuns> = {}

function isRuns(v: unknown): v is IconRuns {
  return typeof v === 'object' && v !== null && 'outline' in v
}

function isMatrix(v: unknown): v is ToneMatrix {
  return (
    Array.isArray(v) &&
    v.length > 0 &&
    v.every((r) => Array.isArray(r) && r.every((n) => typeof n === 'number'))
  )
}

const KEY_RE = /^[A-Za-z]+(\.[A-Za-z0-9]+)+@\d+$/

/** Load generated run records (`name@size` -> runs) and hand matrices into `into`. */
export function loadIconModules(
  modules: Record<string, Record<string, unknown>>,
  into: Record<string, IconRuns> = allIcons
): void {
  for (const mod of Object.values(modules)) {
    for (const value of Object.values(mod)) {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) continue
      for (const [k, v] of Object.entries(value)) {
        if (!KEY_RE.test(k)) continue
        if (isRuns(v)) into[k] = v
        else if (isMatrix(v)) into[k] = toPaths(v)
      }
    }
  }
}

loadIconModules(generatedModules)
loadIconModules(handModules)

/** Hand keys (see `handKeys()`) that have no grid loaded: R3d's ART-01 test asserts this is empty. */
export function missingHandGrids(
  have: Record<string, unknown> = allIcons,
  keys: readonly string[] = handKeys()
): string[] {
  return keys.filter((k) => !(k in have))
}

/** Available icon sizes, sorted descending for nearest-size lookup. */
const SIZES: IconSize[] = [48, 32, 24, 20, 16, 12, 8, 6]

/**
 * Find the nearest available size for an icon: prefer the exact size, then the
 * closest larger size, then the closest smaller size.
 */
function nearestSize(name: IconName, requestedSize: IconSize): IconSize {
  // Exact match
  if (allIcons[`${name}@${String(requestedSize)}`]) return requestedSize

  // Try larger sizes first (ascending)
  for (let i = SIZES.length - 1; i >= 0; i--) {
    const s = SIZES[i]
    if (s > requestedSize && allIcons[`${name}@${String(s)}`]) return s
  }

  // Try smaller sizes (descending)
  for (const s of SIZES) {
    if (s < requestedSize && allIcons[`${name}@${String(s)}`]) return s
  }

  return requestedSize
}

/**
 * Look up the path-run strings for a pixel icon at the given size.
 * Returns undefined if the icon is not generated (e.g. a hand icon not yet authored).
 */
export function iconRuns(name: IconName, size: IconSize): IconRuns | undefined {
  const key = `${name}@${String(size)}`
  if (allIcons[key]) return allIcons[key]

  // Nearest size fallback
  const nearest = nearestSize(name, size)
  return allIcons[`${name}@${String(nearest)}`]
}

/**
 * Check whether an icon has any generated data at any size.
 */
export function hasIcon(name: IconName): boolean {
  for (const s of SIZES) {
    if (allIcons[`${name}@${String(s)}`]) return true
  }
  return false
}
