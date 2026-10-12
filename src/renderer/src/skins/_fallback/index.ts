// Base parts: the text-and-table fallback for every part (SK 4.3).
// A skin that omits a part gets this implementation.
// Built eagerly with import.meta.glob so the list stays in sync with the .tsx files.
// Files without a `part` export (like DataTable.tsx) are skipped.

import { PART_NAMES, type SkinParts } from '../types'
import { collectParts, type PartModule as CollectModule } from '../define'

interface PartModule {
  part?: { name: string; component: React.ComponentType<never> }
}

const modules = import.meta.glob<PartModule>(['./*.tsx', '!./*.test.tsx', '!./wallContract.tsx'], {
  eager: true
})

/** A minimal placeholder that renders nothing. Used until a fallback part file is added. */
function Placeholder(): React.JSX.Element | null {
  return null
}

export function buildBaseParts(mods: Record<string, PartModule> = modules): SkinParts {
  const parts: Record<string, React.ComponentType<never>> = {}
  for (const name of PART_NAMES) parts[name] = Placeholder as React.ComponentType<never>

  // Validate names and duplicates exactly like skin files do.
  const withPart = Object.fromEntries(Object.entries(mods).filter(([, m]) => m.part))
  Object.assign(parts, collectParts(withPart as Record<string, CollectModule>))

  return parts as unknown as SkinParts
}

export const baseParts: SkinParts = buildBaseParts()
