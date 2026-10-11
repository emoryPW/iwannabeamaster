// Helpers for skin authors (SK 4.1, 5.2).

import { PART_NAMES, type SkinDefinition, type SkinParts } from './types'

/**
 * Identity function with type checking: validates that a skin definition
 * has the required shape.
 */
export function defineSkin(def: SkinDefinition): SkinDefinition {
  return def
}

export interface PartModule {
  part?: { name: string; component: React.ComponentType<never> }
}

/**
 * Collect part components from an `import.meta.glob` result.
 * Each module must export `part = { name, component }`.
 * Unknown names and missing `part` exports throw.
 */
export function collectParts(modules: Record<string, PartModule>): Partial<SkinParts> {
  const validNames = new Set<string>(PART_NAMES)
  const parts: Record<string, React.ComponentType<never>> = {}

  for (const [path, mod] of Object.entries(modules)) {
    if (!mod.part) {
      throw new Error(`${path} does not export part`)
    }
    const { name, component } = mod.part
    if (!validNames.has(name)) {
      throw new Error(`Unknown part name "${name}" in ${path}`)
    }
    if (parts[name]) {
      throw new Error(`Duplicate part name "${name}" in ${path}`)
    }
    parts[name] = component
  }

  return parts as Partial<SkinParts>
}
