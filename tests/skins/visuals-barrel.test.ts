// SKN-11 (R9-findings R3): production files under skins/ never import the @renderer/visuals barrel
// (its index pulls the whole visuals tree, and visuals imports the skin facade). Deep imports are fine.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const skinsDir = join(process.cwd(), 'src/renderer/src/skins')

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? walk(join(dir, e.name))
      : /\.tsx?$/.test(e.name) && !/\.(test|gallery)\.tsx?$/.test(e.name)
        ? [join(dir, e.name)]
        : []
  )
}

/** A specifier names the visuals barrel when it ends at `visuals` or `visuals/index`. */
export const isVisualsBarrel = (spec: string): boolean =>
  /(^|\/)visuals(\/index)?$/.test(spec) && (spec.startsWith('@renderer/') || spec.startsWith('.'))

describe('SKN-11 skins never import the visuals barrel', () => {
  it('the matcher separates the barrel from deep imports', () => {
    for (const s of ['@renderer/visuals', '../../visuals', '../../../visuals/index'])
      expect(isVisualsBarrel(s), s).toBe(true)
    for (const s of ['@renderer/visuals/mosaic', '../../visuals/svg', 'visuals'])
      expect(isVisualsBarrel(s), s).toBe(false)
  })

  it('no production skin file imports it', () => {
    const files = walk(skinsDir)
    expect(files.length).toBeGreaterThan(50)
    const bad = files.filter((f) => {
      const src = readFileSync(f, 'utf8')
      return [...src.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].some((m) =>
        isVisualsBarrel(m[1])
      )
    })
    expect(bad.map((f) => f.slice(skinsDir.length))).toEqual([])
  })
})
