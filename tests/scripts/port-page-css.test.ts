// The page CSS port tool (scripts/port-page-css.mjs): selectors, tiers, renames and the generated files, on a fixture.
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'

interface Cfg {
  skin: string
  label: string
  shellClass: string
  tiers: Record<string, string>
  classRenames: Record<string, string>
  dropDecls: string[]
  skip: string[]
  extra: Record<string, string>
  tokens: Record<string, string>
  tokensComment: string
  spacing?: { comment: string; gap: string; selectors: string[] }
}
interface Mod {
  PRESETS: Record<string, Cfg>
  mapSelector(sel: string, cfg: Cfg, warnings?: string[]): string | null
  portCss(css: string, cfg: Cfg, warnings?: string[]): string | null
  portAll(cfg: Cfg, srcDir: string): Promise<{ files: Map<string, string>; warnings: string[] }>
}
const mod = (await import(
  pathToFileURL(join(import.meta.dirname, '../../scripts/port-page-css.mjs')).href
)) as Mod

const cfg: Cfg = {
  skin: 'demo',
  label: 'Demo',
  shellClass: 'dm-shell',
  tiers: { full: 'full', medium: 'mid' },
  classRenames: { 'pq-window': 'dm-window', 'pq-title': 'dm-title' },
  dropDecls: ['image-rendering'],
  skip: ['skipped'],
  extra: { 'empty.css': 'page-empty.css' },
  tokens: { '--px': '3px' },
  tokensComment: 'Demo aliases.'
}

describe('port-page-css mapSelector', () => {
  it('switches the skin attribute', () => {
    expect(mod.mapSelector("html[data-skin='pixel'] .pq-x", cfg)).toBe(
      "html[data-skin='demo'] .pq-x"
    )
  })
  it('maps a tier to the shell class and drops tiers the skin lacks', () => {
    expect(mod.mapSelector("html[data-skin='pixel'][data-tier='medium'] .a", cfg)).toBe(
      "html[data-skin='demo'] .dm-shell--mid .a"
    )
    expect(mod.mapSelector("html[data-skin='pixel'][data-tier='tight'] .a", cfg)).toBeNull()
  })
  it('maps :is tier lists to the surviving tiers', () => {
    expect(
      mod.mapSelector(
        "html[data-skin='pixel']:is([data-tier='medium'], [data-tier='tight']) .a",
        cfg
      )
    ).toBe("html[data-skin='demo'] .dm-shell--mid .a")
    expect(
      mod.mapSelector(
        "html[data-skin='pixel']:is([data-tier='full'], [data-tier='medium']) .a",
        cfg
      )
    ).toBe("html[data-skin='demo'] :is(.dm-shell--full, .dm-shell--mid) .a")
    expect(
      mod.mapSelector(
        "html[data-skin='pixel']:is([data-tier='compact'], [data-tier='tight']) .a",
        cfg
      )
    ).toBeNull()
  })
  it('treats a bare [data-tier] as any tier', () => {
    expect(mod.mapSelector("html[data-skin='pixel'][data-tier] .a", cfg)).toBe(
      "html[data-skin='demo'] .a"
    )
  })
  it('renames whole classes and prefixed ones, not look-alikes', () => {
    expect(mod.mapSelector('.pq-window > .pq-window-body, .pq-title-actions', cfg)).toBe(
      '.dm-window > .dm-window-body, .dm-title-actions'
    )
    expect(mod.mapSelector('.pq-windowx', cfg)).toBe('.pq-windowx')
  })
  it('warns and drops tier forms it cannot map', () => {
    const w: string[] = []
    expect(mod.mapSelector("html[data-skin='pixel']:not([data-tier='full']) .a", cfg, w)).toBeNull()
    expect(w).toHaveLength(1)
  })
})

describe('port-page-css portCss and portAll', () => {
  const src = `/* Pixel Quest HD: Demo page. */
@layer skin {
  html[data-skin='pixel'] .pq-d {
    gap: calc(4 * var(--px));
    image-rendering: pixelated;
  }
  html[data-skin='pixel'][data-tier='tight'] .pq-d {
    gap: 0;
  }
  html[data-skin='pixel']:is([data-tier='medium'], [data-tier='tight']) .pq-d > .pq-title {
    flex-wrap: wrap;
  }
  html[data-skin='pixel'] .pq-sprite {
    image-rendering: pixelated;
  }
}
`
  it('ports a stylesheet: header, skin, tiers, drops', () => {
    const out = mod.portCss(src, cfg) as string
    expect(out).toContain('/* Demo (ported from pixel layout): Demo page. */')
    expect(out).toContain("html[data-skin='demo'] .pq-d {")
    expect(out).toContain('gap: calc(4 * var(--px));')
    expect(out).toContain("html[data-skin='demo'] .dm-shell--mid .pq-d > .dm-title")
    expect(out).not.toContain('pixelated')
    expect(out).not.toContain('tight')
    expect(out).not.toContain('pq-sprite')
    expect(out).not.toContain("data-skin='pixel'")
  })
  it('returns null when nothing is left', () => {
    expect(
      mod.portCss("@layer skin { html[data-skin='pixel'][data-tier='tight'] .a { top: 0 } }", cfg)
    ).toBeNull()
  })
  it('portAll writes page files, extras and the alias file, and honours skip', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'port-css-'))
    writeFileSync(join(dir, 'page-a.css'), src)
    writeFileSync(join(dir, 'page-skipped.css'), src)
    writeFileSync(join(dir, 'empty.css'), src)
    writeFileSync(join(dir, 'other.css'), src)
    const { files } = await mod.portAll(cfg, dir)
    expect([...files.keys()].sort()).toEqual(['page-0-tokens.css', 'page-a.css', 'page-empty.css'])
    expect(files.get('page-0-tokens.css')).toContain('--px: 3px;')
    expect(files.get('page-0-tokens.css')).toContain("html[data-skin='demo']")
  })
  it('has a ukiyoe preset', () => {
    expect(mod.PRESETS.ukiyoe.shellClass).toBe('uk-shell')
  })
})
