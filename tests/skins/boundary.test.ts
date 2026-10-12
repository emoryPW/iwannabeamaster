// SKN-11b import boundary test (D20).
// (a) Files outside R/skins/ import skins only through @renderer/skins (index, parts, types, context).
// (b) Files under S/**/parts/** and S/_fallback/** import nothing from @renderer/data/** or @renderer/features/**.
// (c) Nothing imports skins/<id>/** from outside that skin.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve, dirname } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()
const rendererDir = join(root, 'src/renderer/src')
const skinsDir = join(rendererDir, 'skins')

const REGISTRY = 'src/renderer/src/skins/registry.ts'

/** The exact alias specifiers that code outside skins/ may import. */
const ALLOWED_SKINS_IMPORTS = new Set([
  '@renderer/skins',
  '@renderer/skins/parts',
  '@renderer/skins/types',
  '@renderer/skins/context'
])

/** Recursively collect .ts and .tsx files. */
function walk(dir: string, ext = /\.[tj]sx?$/): string[] {
  const out: string[] = []
  try {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules') continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) out.push(...walk(full, ext))
      else if (ext.test(entry.name)) out.push(full)
    }
  } catch {
    // directory may not exist yet
  }
  return out
}

/** Extract import/require specifiers from a source file. */
function importSpecifiers(filePath: string): string[] {
  const src = readFileSync(filePath, 'utf8')
  const specs: string[] = []
  // ES imports: import ... from '...' and import '...'
  for (const m of src.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)) {
    specs.push(m[1])
  }
  // Dynamic imports: import('...')
  for (const m of src.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    specs.push(m[1])
  }
  return specs
}

/** Resolve a relative import to a repo-relative path. */
function resolveRelative(fromFile: string, spec: string): string {
  return relative(rendererDir, resolve(dirname(fromFile), spec))
}

/** Check whether a resolved path or alias points into skins in a forbidden way. */
function isSkinsDeepImport(spec: string, fromFile: string): boolean {
  // Alias specifiers (the shared _kit is public, SK 4.2)
  if (spec.startsWith('@renderer/skins')) {
    if (spec === '@renderer/skins/_kit' || spec.startsWith('@renderer/skins/_kit/')) return false
    return !ALLOWED_SKINS_IMPORTS.has(spec)
  }
  // Relative specifiers
  if (spec.startsWith('./') || spec.startsWith('../')) {
    const resolved = resolveRelative(fromFile, spec)
    if (!resolved.startsWith('skins/') && !resolved.startsWith('skins\\')) return false
    if (resolved === 'skins/_kit' || resolved.startsWith('skins/_kit/')) return false
    // Check against allowed barrel names
    const bare = resolved.replace(/\.tsx?$/, '')
    if (['skins', 'skins/index', 'skins/parts', 'skins/types', 'skins/context'].includes(bare))
      return false
    return true
  }
  return false
}

/** Discover part directories and _fallback under skins/. */
function partAndFallbackDirs(): string[] {
  const dirs: string[] = []
  // Walk all skins subdirectories
  try {
    for (const entry of readdirSync(skinsDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const skinDir = join(skinsDir, entry.name)
      // _fallback is a part-like directory
      if (entry.name === '_fallback') {
        dirs.push(skinDir)
        continue
      }
      // Look for parts/ subdirectories at any depth
      const partsDir = join(skinDir, 'parts')
      try {
        if (statSync(partsDir).isDirectory()) dirs.push(partsDir)
      } catch {
        // no parts dir
      }
    }
  } catch {
    // skins dir may not exist
  }
  return dirs
}

/** Check if a specifier reaches @renderer/data or @renderer/features (alias or relative). */
function importsDataOrFeatures(spec: string, fromFile: string): boolean {
  // Alias form
  if (
    spec === '@renderer/data' ||
    spec.startsWith('@renderer/data/') ||
    spec === '@renderer/features' ||
    spec.startsWith('@renderer/features/')
  ) {
    return true
  }
  // Relative form
  if (spec.startsWith('./') || spec.startsWith('../')) {
    const resolved = resolveRelative(fromFile, spec)
    if (resolved.startsWith('data/') || resolved.startsWith('data\\')) return true
    if (resolved.startsWith('features/') || resolved.startsWith('features\\')) return true
  }
  return false
}

/** Get the skin id a file belongs to, or null. */
function skinIdOf(file: string): string | null {
  const rel = relative(skinsDir, file)
  if (rel.startsWith('..')) return null
  const first = rel.split(/[\\/]/)[0]
  if (first.startsWith('_')) return null
  return first
}

/** Get all skin directories that exist (excluding _ prefixed). */
function builtSkinIds(): string[] {
  try {
    return readdirSync(skinsDir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !e.name.startsWith('_'))
      .map((e) => e.name)
  } catch {
    return []
  }
}

// --- Boundary checker as a pure function for negative testing ---

interface Violation {
  file: string
  spec: string
  rule: 'a' | 'b' | 'c'
}

function checkBoundary(
  files: { path: string; specs: string[] }[],
  opts: {
    rendererDir: string
    skinsDir: string
    partDirs: string[]
    skinIds: string[]
  }
): Violation[] {
  const violations: Violation[] = []

  for (const { path: file, specs } of files) {
    const fileRel = relative(opts.rendererDir, file)
    const isInsideSkins = fileRel.startsWith('skins/') || fileRel.startsWith('skins\\')
    const fileSkinId = skinIdOf(file)
    const isInPartDir = opts.partDirs.some(
      (d) => file.startsWith(d + '/') || file.startsWith(d + '\\') || file === d
    )

    for (const spec of specs) {
      // (a) files outside skins/ must not deep-import skins
      if (!isInsideSkins && isSkinsDeepImport(spec, file)) {
        violations.push({ file: relative(root, file), spec, rule: 'a' })
      }
      // (b) part files and fallback files must not import data or features
      if (isInPartDir && importsDataOrFeatures(spec, file)) {
        violations.push({ file: relative(root, file), spec, rule: 'b' })
      }
      // (c) nothing imports skins/<id>/** (or its bare index) from outside that skin
      for (const skinId of opts.skinIds) {
        let hit =
          spec === `@renderer/skins/${skinId}` || spec.startsWith(`@renderer/skins/${skinId}/`)
        if (!hit && (spec.startsWith('./') || spec.startsWith('../'))) {
          const resolved = resolveRelative(file, spec).replace(/\\/g, '/')
          hit = resolved === `skins/${skinId}` || resolved.startsWith(`skins/${skinId}/`)
        }
        if (hit && fileSkinId !== skinId) {
          // Exception: the registry statically imports the default skin
          if (relative(root, file).replace(/\\/g, '/') === REGISTRY && skinId === 'pixel') continue
          violations.push({ file: relative(root, file), spec, rule: 'c' })
        }
      }
    }
  }

  return violations
}

// Real tests run through checkBoundary. Test files are in scope too.
const realFiles = walk(join(root, 'src')).map((path) => ({ path, specs: importSpecifiers(path) }))
const realViolations = checkBoundary(realFiles, {
  rendererDir,
  skinsDir,
  partDirs: partAndFallbackDirs(),
  skinIds: builtSkinIds()
})

describe('SKN-11b import boundary', () => {
  it('(a) files outside skins/ import skins only through the barrel (or _kit)', () => {
    expect(realViolations.filter((v) => v.rule === 'a')).toEqual([])
  })

  it('(b) part files and fallback files do not import from data or features', () => {
    // Tests are exempt from (b): they use the shared axe helper in @renderer/data/testing.
    expect(realViolations.filter((v) => v.rule === 'b' && !/\.test\.tsx?$/.test(v.file))).toEqual(
      []
    )
  })

  it('(c) nothing imports skins/<id>/** from outside that skin', () => {
    // Tests under skins/ may read a skin's files (e.g. _kit palette vs pixel tokens).
    const exempt = (f: string): boolean =>
      /\.test\.tsx?$/.test(f) && f.replace(/\\/g, '/').includes('/skins/_kit/')
    expect(realViolations.filter((v) => v.rule === 'c' && !exempt(v.file))).toEqual([])
  })

  // Negative tests: the checker must catch violations
  describe('negative cases', () => {
    const skinIds = builtSkinIds()
    const dirs = partAndFallbackDirs()

    it('catches an alias deep import from outside skins', () => {
      const fakeFile = join(rendererDir, 'app/Broken.tsx')
      const result = checkBoundary(
        [{ path: fakeFile, specs: ['@renderer/skins/pixel/parts/Panel'] }],
        { rendererDir, skinsDir, partDirs: dirs, skinIds }
      )
      expect(result.length).toBeGreaterThan(0)
      expect(result.some((v) => v.rule === 'a')).toBe(true)
    })

    it('catches a relative deep import from outside skins', () => {
      const fakeFile = join(rendererDir, 'app/Broken.tsx')
      const result = checkBoundary([{ path: fakeFile, specs: ['../skins/pixel/parts/Panel'] }], {
        rendererDir,
        skinsDir,
        partDirs: dirs,
        skinIds
      })
      expect(result.length).toBeGreaterThan(0)
      expect(result.some((v) => v.rule === 'a')).toBe(true)
    })

    it('catches a data import from _fallback', () => {
      const fakeFile = join(skinsDir, '_fallback/Broken.tsx')
      const result = checkBoundary([{ path: fakeFile, specs: ['@renderer/data/mirror'] }], {
        rendererDir,
        skinsDir,
        partDirs: dirs,
        skinIds
      })
      expect(result.length).toBeGreaterThan(0)
      expect(result.some((v) => v.rule === 'b')).toBe(true)
    })

    it('catches a relative data import from _fallback', () => {
      const fakeFile = join(skinsDir, '_fallback/Broken.tsx')
      const result = checkBoundary([{ path: fakeFile, specs: ['../../data/mirror'] }], {
        rendererDir,
        skinsDir,
        partDirs: dirs,
        skinIds
      })
      expect(result.length).toBeGreaterThan(0)
      expect(result.some((v) => v.rule === 'b')).toBe(true)
    })

    it('catches a cross-skin import', () => {
      // A file in one skin importing from another
      if (skinIds.length === 0) return
      const fakeFile = join(skinsDir, '_fallback/Broken.tsx')
      const result = checkBoundary(
        [{ path: fakeFile, specs: [`@renderer/skins/${skinIds[0]}/parts/Panel`] }],
        { rendererDir, skinsDir, partDirs: dirs, skinIds }
      )
      expect(result.length).toBeGreaterThan(0)
      expect(result.some((v) => v.rule === 'c')).toBe(true)
    })

    it('allows _kit imports from outside skins', () => {
      const r = checkBoundary(
        [{ path: join(rendererDir, 'app/OK.tsx'), specs: ['@renderer/skins/_kit/grain'] }],
        { rendererDir, skinsDir, partDirs: dirs, skinIds }
      )
      expect(r).toEqual([])
    })

    it('catches a look-alike barrel name', () => {
      const r = checkBoundary(
        [{ path: join(rendererDir, 'app/Bad.tsx'), specs: ['../skins/partsHack'] }],
        { rendererDir, skinsDir, partDirs: dirs, skinIds }
      )
      expect(r.some((v) => v.rule === 'a')).toBe(true)
    })

    it('catches a bare skin index import from _kit', () => {
      for (const spec of ['@renderer/skins/pixel', '../pixel']) {
        const r = checkBoundary([{ path: join(skinsDir, '_kit/x.ts'), specs: [spec] }], {
          rendererDir,
          skinsDir,
          partDirs: dirs,
          skinIds
        })
        expect(r.some((v) => v.rule === 'c')).toBe(true)
      }
    })

    it('does not exempt a look-alike registry file', () => {
      const r = checkBoundary(
        [
          {
            path: join(rendererDir, 'features/foo/registry.ts'),
            specs: ['@renderer/skins/pixel/parts/Panel']
          }
        ],
        { rendererDir, skinsDir, partDirs: dirs, skinIds }
      )
      expect(r.some((v) => v.rule === 'c')).toBe(true)
    })

    it('allows barrel imports from outside skins', () => {
      const fakeFile = join(rendererDir, 'app/OK.tsx')
      const result = checkBoundary(
        [
          {
            path: fakeFile,
            specs: [
              '@renderer/skins',
              '@renderer/skins/parts',
              '@renderer/skins/types',
              '@renderer/skins/context'
            ]
          }
        ],
        { rendererDir, skinsDir, partDirs: dirs, skinIds }
      )
      expect(result).toEqual([])
    })
  })
})
