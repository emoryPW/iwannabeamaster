// REL-01..05: release documents and packaging inputs stay consistent with the game (docs track, 1.0.0).
import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getAppVersion } from '@shared/buildInfo'
import enAbout from '@shared/locales/en/about.json'
import zhAbout from '@shared/locales/zh-CN/about.json'

const ROOT = join(__dirname, '../..')
const read = (f: string): string => readFileSync(join(ROOT, f), 'utf8')
const pkg = JSON.parse(read('package.json')) as { version: string; license: string }

interface PeFns {
  peIconCounts: (b: Buffer) => { groups: number; icons: number }
}
interface NoticeFns {
  ROOTS: string[]
  collect: () => string[]
  render: () => string
}

describe('REL-01 version', () => {
  it('the version the About page shows equals package.json, which equals the lockfile and 1.0.0', () => {
    expect(getAppVersion()).toBe(pkg.version)
    const lock = JSON.parse(read('package-lock.json')) as {
      version: string
      packages: Record<string, { version: string }>
    }
    expect(lock.version).toBe(pkg.version)
    expect(lock.packages[''].version).toBe(pkg.version)
    expect(pkg.version).toBe('1.0.0')
    expect(read('CHANGELOG.md')).toContain(`## ${pkg.version}`)
  })

  it('the game itself is UNLICENSED and a draft EULA says the owner must finalise it', () => {
    expect(pkg.license).toBe('UNLICENSED')
    expect(read('EULA.md')).toMatch(/owner must replace/i)
  })
})

describe('REL-02 store credit line', () => {
  const authors = JSON.parse(
    read('src/renderer/src/skins/pixel/assets/game-icons/AUTHORS.json')
  ) as string[]
  const names = authors.map((s) =>
    s
      .split('-')
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(' ')
  )
  const cases: [string, string, string][] = [
    ['en', 'docs/release/store-page.en.md', enAbout.about.artCredit],
    ['zh-CN', 'docs/release/store-page.zh-CN.md', zhAbout.about.artCredit]
  ]
  it.each(cases)('the %s store page carries the About credit line verbatim', (_l, file, line) => {
    const page = read(file)
    expect(page).toContain(line)
    for (const n of names) expect(page).toContain(n)
    expect(page).not.toMatch(/redrawn as pixel art|已重绘成像素风/)
  })

  it.each(['docs/release/store-page.en.md', 'docs/release/store-page.zh-CN.md'])(
    '%s names the five selectable looks and the 80 to 200 percent scale, not the unbuilt ones',
    (file) => {
      const page = read(file)
      const looks = file.includes('zh-CN')
        ? ['像素远征', '浮世绘', '丹青', '冒险手册', '卡册']
        : ['Pixel Quest', 'Ukiyo-e', 'Danqing', "Adventurer's Handbook", 'Card Album']
      for (const l of looks) expect(page).toContain(l)
      expect(page).toMatch(file.includes('zh-CN') ? /80% 到 200%/ : /80 to 200 percent/)
      expect(page).toContain('93')
    }
  )
})

describe('REL-03 third-party notices', () => {
  it('THIRD-PARTY-NOTICES.txt is current and has a block for every bundled library', async () => {
    const mod = (await import(join(ROOT, 'scripts/gen-third-party-notices.mjs'))) as NoticeFns
    const text = read('THIRD-PARTY-NOTICES.txt')
    expect(text).toBe(mod.render())
    for (const name of mod.ROOTS) expect(text).toMatch(new RegExp(`^${name} \\d`, 'm'))
    expect(text).toContain('Permission is hereby granted, free of charge')
  })

  it('the notices ship through extraResources and pack-verify asserts them and the icon', () => {
    expect(read('electron-builder.yml')).toMatch(
      /from: THIRD-PARTY-NOTICES\.txt\s+to: licenses\/THIRD-PARTY-NOTICES\.txt/
    )
    const verify = read('scripts/pack-verify.mjs')
    expect(verify).toContain('THIRD-PARTY-NOTICES.txt')
    expect(verify).toContain('icon.icns')
    expect(verify).toContain('peIconCounts')
  })
})

describe('REL-04 exe icon reader', () => {
  /** A minimal PE32+ with one .rsrc section holding one RT_GROUP_ICON and one RT_ICON resource. */
  function fakeExe(withIcon: boolean): Buffer {
    const buf = Buffer.alloc(0x600)
    buf.writeUInt16LE(0x5a4d, 0)
    buf.writeUInt32LE(0x80, 0x3c)
    buf.writeUInt32LE(0x4550, 0x80)
    buf.writeUInt16LE(1, 0x80 + 6) // one section
    buf.writeUInt16LE(240, 0x80 + 20) // optional header size
    const opt = 0x80 + 24
    buf.writeUInt16LE(0x20b, opt)
    buf.writeUInt32LE(withIcon ? 0x1000 : 0, opt + 112 + 2 * 8) // resource data directory
    const sec = opt + 240
    buf.writeUInt32LE(0x400, sec + 8) // virtual size
    buf.writeUInt32LE(0x1000, sec + 12) // virtual address
    buf.writeUInt32LE(0x400, sec + 16) // raw size
    buf.writeUInt32LE(0x200, sec + 20) // raw pointer
    const dir = (at: number, ids: number[], next: (i: number) => number): void => {
      buf.writeUInt16LE(ids.length, at + 14)
      ids.forEach((id, i) => {
        buf.writeUInt32LE(id, at + 16 + i * 8)
        buf.writeUInt32LE(next(i) >>> 0, at + 20 + i * 8)
      })
    }
    // root (0x200): ids 3 and 14, subdirectories at +0x20 and +0x40, each with one leaf entry
    dir(0x200, [3, 14], (i) => 0x80000000 | (0x20 + i * 0x20))
    dir(0x220, [1], () => 0x80000000 | 0x60)
    dir(0x240, [1], () => 0x80000000 | 0x80)
    dir(0x260, [1033], () => 0xa0) // language leaf (data entry offset)
    dir(0x280, [1033], () => 0xa0)
    return buf
  }

  it('counts the icon resources of a PE file, and none for a PE without resources', async () => {
    const { peIconCounts } = (await import(join(ROOT, 'scripts/lib/pe-icons.mjs'))) as PeFns
    expect(peIconCounts(fakeExe(true))).toEqual({ groups: 1, icons: 1, sizes: [] })
    expect(peIconCounts(fakeExe(false))).toEqual({ groups: 0, icons: 0, sizes: [] })
    expect(peIconCounts(Buffer.from('not an exe'))).toEqual({ groups: 0, icons: 0, sizes: [] })
  })
})

describe('REL-05 release documents', () => {
  it('exist, and the privacy pages agree with the code on where data lives', () => {
    for (const f of [
      'docs/release/HANDOFF.md',
      'docs/release/CHECKLIST.md',
      'docs/release/RELEASE-NOTES.en.md',
      'docs/release/RELEASE-NOTES.zh-CN.md',
      'docs/release/PRIVACY.md',
      'docs/release/PRIVACY.zh-CN.md'
    ])
      expect(existsSync(join(ROOT, f)), f).toBe(true)
    for (const f of ['docs/release/PRIVACY.md', 'docs/release/PRIVACY.zh-CN.md']) {
      const text = read(f)
      expect(text).toContain('IWannaBeAMaster')
      expect(text).toContain('save-*.json')
      expect(text).toContain('store.steampowered.com')
    }
  })

  it('the handoff runs the documented mac release script and no stale R10 notes remain', () => {
    expect(read('docs/release/HANDOFF.md')).toContain('node scripts/release/build-mac-release.mjs')
    expect(read('docs/planning/PLAN.en.md')).toContain(
      '4. **Build:** `node scripts/release/build-mac-release.mjs`'
    )
    expect(read('docs/release/CHECKLIST.md')).not.toMatch(
      /R10|T25 drafts|Boutique Bitmap 9x9; its notice is not/
    )
  })

  it('both release notes and both store pages keep 93 as the Steam count', () => {
    for (const f of ['RELEASE-NOTES.en.md', 'RELEASE-NOTES.zh-CN.md'])
      expect(read(`docs/release/${f}`)).toContain('93')
    expect(read('CHANGELOG.md')).toMatch(/111[^\n]*93/)
  })
})
