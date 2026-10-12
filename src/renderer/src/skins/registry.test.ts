// SKN-04 registry tests, SKN-04b built-skins parity, collectParts validation.
import { describe, expect, it } from 'vitest'
import { BUILT_SKINS } from '@shared/skins'
import type { SkinDefinition } from './types'
import { availableSkins, loadSkin, loadSkinWith } from './registry'
import { collectParts } from './define'

describe('SKN-04 registry', () => {
  it('availableSkins() lists the built skins', () => {
    expect([...availableSkins()].sort()).toEqual([
      'card-album',
      'danqing',
      'pixel',
      'tabletop',
      'ukiyoe'
    ])
  })

  it('pixel and ukiyoe name the grand celebration art "hero" (celebration.heroLabel)', async () => {
    expect((await loadSkin('pixel')).celebration?.heroLabel).toBe(true)
    expect((await loadSkin('ukiyoe')).celebration?.heroLabel).toBe(true)
  })

  it('never lists _kit or _fallback', () => {
    const skins = availableSkins()
    expect(skins).not.toContain('_kit')
    expect(skins).not.toContain('_fallback')
  })

  it('unknown id gives pixel', async () => {
    // 'summit' is a known skin id but not built; loadSkin falls back to pixel.
    const def = await loadSkin('summit')
    expect(def.id).toBe('pixel')
  })

  it('default skin loads synchronously (pixel)', async () => {
    const def = await loadSkin('pixel')
    expect(def.id).toBe('pixel')
    expect(def.paletteVars.length).toBeGreaterThan(0)
  })

  it('a rejecting loader gives pixel (never a blank screen)', async () => {
    const fakeLoaders = {
      './summit/index.ts': () => Promise.reject(new Error('chunk failed'))
    }
    const def = await loadSkinWith(fakeLoaders, 'summit')
    expect(def.id).toBe('pixel')
  })

  it('a successful non-default loader returns the loaded skin', async () => {
    const fakeDef: SkinDefinition = {
      id: 'summit',
      paletteVars: ['--test'],
      parts: {}
    }
    const fakeLoaders = {
      './summit/index.ts': () => Promise.resolve({ default: fakeDef })
    }
    const def = await loadSkinWith(fakeLoaders, 'summit')
    expect(def.id).toBe('summit')
    expect(def.paletteVars).toEqual(['--test'])
  })

  it('calls styles() on the loaded skin', async () => {
    let stylesCalled = false
    const fakeDef: SkinDefinition = {
      id: 'summit',
      paletteVars: [],
      parts: {},
      styles: () => {
        stylesCalled = true
        return Promise.resolve(undefined)
      }
    }
    const fakeLoaders = {
      './summit/index.ts': () => Promise.resolve({ default: fakeDef })
    }
    await loadSkinWith(fakeLoaders, 'summit')
    expect(stylesCalled).toBe(true)
  })
})

describe('SKN-04b built-skins parity', () => {
  it('availableSkins() equals BUILT_SKINS', () => {
    expect([...availableSkins()].sort()).toEqual([...BUILT_SKINS].sort())
  })
})

describe('collectParts', () => {
  const FakeComponent = (() => null) as React.ComponentType<never>

  it('collects valid parts', () => {
    const modules = {
      './Panel.tsx': { part: { name: 'Panel', component: FakeComponent } }
    }
    const result = collectParts(modules)
    expect(result.Panel).toBe(FakeComponent)
  })

  it('throws on duplicate part names', () => {
    const modules = {
      './Panel.tsx': { part: { name: 'Panel', component: FakeComponent } },
      './Panel2.tsx': { part: { name: 'Panel', component: FakeComponent } }
    }
    expect(() => collectParts(modules)).toThrow(/Duplicate part name "Panel"/)
  })

  it('throws on unknown part names', () => {
    const modules = {
      './Pannel.tsx': { part: { name: 'Pannel', component: FakeComponent } }
    }
    expect(() => collectParts(modules)).toThrow(/Unknown part name "Pannel"/)
  })

  it('throws when module does not export part', () => {
    const modules = {
      './Broken.tsx': {} as { part?: undefined }
    }
    expect(() => collectParts(modules)).toThrow(/does not export part/)
  })
})
