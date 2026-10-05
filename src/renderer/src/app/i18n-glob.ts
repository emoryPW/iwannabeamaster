// The only file that globs the locale files (PLAN 9): src/shared stays glob-free to keep core purity.
// Namespaces are src/shared/locales/<lng>/<ns>.json; feature tasks add their own files and nothing else.
import type { Lang } from '@shared/types'

export type Resources = Record<string, Record<string, Record<string, unknown>>>

const modules = import.meta.glob<Record<string, unknown>>('../../../shared/locales/*/*.json', {
  eager: true,
  import: 'default'
})

/** Group the globbed modules as { lng: { ns: content } }. */
export function groupLocaleModules(mods: Record<string, Record<string, unknown>>): Resources {
  const out: Resources = {}
  for (const [path, content] of Object.entries(mods)) {
    const m = /\/locales\/([^/]+)\/([^/]+)\.json$/.exec(path)
    if (!m?.[1] || !m[2]) continue
    ;(out[m[1]] ??= {})[m[2]] = content
  }
  return out
}

export function loadResources(): Resources {
  return groupLocaleModules(modules)
}

export function namespacesOf(resources: Resources, lng: Lang): string[] {
  return Object.keys(resources[lng] ?? {})
}
