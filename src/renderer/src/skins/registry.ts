// Skin registry: discovers skins from the filesystem and loads them (SK 4.1).

import { DEFAULT_SKIN, isSkin, type Skin } from '@shared/skins'
import type { SkinDefinition } from './types'

// The default skin arrives through an eager glob entry: synchronous, no flash, no suspense, and
// no other file imports skins/pixel (SKN-11b rule c).
const eager = import.meta.glob<{ default: SkinDefinition }>('./pixel/index.ts', { eager: true })
const pixel = eager['./pixel/index.ts'].default

/** The default skin's definition, available synchronously. */
export const defaultSkinDefinition: SkinDefinition = pixel

type SkinLoader = () => Promise<{ default: SkinDefinition }>

// One lazy chunk per skin, discovered by glob (only folders that aren't _kit or _fallback).
const loaders: Record<string, SkinLoader> = import.meta.glob<{
  default: SkinDefinition
}>('./[!_]*/index.ts')

/**
 * The skins whose folder exists in the renderer.
 * Must equal `BUILT_SKINS` from `@shared/skins` (SKN-04b).
 */
export function availableSkins(): Skin[] {
  return Object.keys(loaders)
    .map((p) => p.split('/')[1])
    .filter(isSkin)
}

/**
 * Load a skin definition. The default skin returns synchronously (it is
 * statically imported). An unknown id or a failed chunk returns the default
 * skin -- never a blank screen.
 */
export function loadSkin(id: Skin): Promise<SkinDefinition> {
  return loadSkinWith(loaders, id)
}

/** Test seam: not exported from the barrel; import by path. */
export async function loadSkinWith(
  ldr: Record<string, SkinLoader>,
  id: Skin
): Promise<SkinDefinition> {
  if (id === DEFAULT_SKIN) return pixel
  const load = ldr[`./${id}/index.ts`]
  if (!load) return pixel
  try {
    const def = (await load()).default
    await def.styles?.()
    return def
  } catch {
    return pixel
  }
}
