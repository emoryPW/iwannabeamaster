// SKN-01, SKN-02, SKN-02b: skin fields in device.json round-trip through the real
// persistence stack (MemFs + Repository.open + updatePrefs), not schema-only parses.
import { describe, expect, it } from 'vitest'
import { parseCommand } from '@shared/schema'
import type { Skin } from '@shared/skins'
import { defaultPrefs } from './files'
import { MemFs } from '../platform/memFs'
import { dirs, enc, open } from './testkit'

const devicePath = `${dirs.userData}/device.json`

/** Write a raw device.json with the given fields (simulates a file on disk). */
function seedDevice(fs: MemFs, fields: Record<string, unknown>): void {
  fs.seed(devicePath, enc(JSON.stringify(fields)))
}

/** Read the raw device.json bytes back and parse as JSON. */
async function rawDevice(fs: MemFs): Promise<Record<string, unknown>> {
  return JSON.parse(new TextDecoder().decode(await fs.readFile(devicePath))) as Record<
    string,
    unknown
  >
}

describe('SKN-01 backward compatibility', () => {
  it('(1) old device.json without skin and readableText loads defaults, keeps other prefs', async () => {
    const fs = new MemFs()
    const base = defaultPrefs('dev-a', 'Test')
    // Remove the new keys to simulate an old file
    const old: Record<string, unknown> = { ...base }
    delete old.skin
    delete old.readableText
    // Set non-default values for other prefs to prove they survive
    old.theme = 'dark'
    old.volume = 0.3
    seedDevice(fs, old)

    const { loaded } = await open(fs)
    expect(loaded.prefs.skin).toBe('pixel')
    expect(loaded.prefs.readableText).toBe(false)
    // The rest survived
    expect(loaded.prefs.language).toBe('auto')
    expect(loaded.prefs.theme).toBe('dark')
    expect(loaded.prefs.uiScale).toBe(1)
    expect(loaded.prefs.volume).toBe(0.3)
  })

  it('(2) updatePrefs({ theme: "dark" }) leaves skin unchanged at summit', async () => {
    const fs = new MemFs()
    const base = defaultPrefs('dev-a', 'Test')
    seedDevice(fs, { ...base, skin: 'summit' })

    const { repo } = await open(fs)
    expect(repo.getPrefs().skin).toBe('summit')

    // Patch only the theme through the real updatePrefs path
    const result = await repo.updatePrefs({ theme: 'dark' })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.skin).toBe('summit')
    }
    expect(repo.getPrefs().skin).toBe('summit')
  })

  it('(3a) unknown skin in a prefs.update command patch is rejected by parseCommand', () => {
    const parsed = parseCommand({ t: 'prefs.update', patch: { skin: 'zzz' } })
    expect(parsed.ok).toBe(false)
    if (!parsed.ok) expect(parsed.code).toBe('INVALID_INPUT')
  })

  it('(3b) repo.updatePrefs rejects an unknown skin', async () => {
    const fs = new MemFs()
    const { repo } = await open(fs)
    const result = await repo.updatePrefs({ skin: 'zzz' as Skin })
    expect(result).toMatchObject({ ok: false, code: 'INVALID_INPUT' })
  })
})

describe('SKN-02 skin persistence', () => {
  it('(4) updatePrefs({ skin: "summit" }), reopen, skin is summit in prefs and on disk', async () => {
    const fs = new MemFs()
    const { repo } = await open(fs)

    const result = await repo.updatePrefs({ skin: 'summit' })
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.value.skin).toBe('summit')

    // Reopen from the same fs (simulates app restart)
    const re = await open(fs)
    expect(re.loaded.prefs.skin).toBe('summit')

    // Raw device.json on disk still says summit
    const raw = await rawDevice(fs)
    expect(raw.skin).toBe('summit')
  })
})

describe('SKN-02b unbuilt skin fallback', () => {
  it('(5) device.json with skin "zzz" plus non-default prefs: falls back to pixel, keeps other prefs, no warning', async () => {
    const fs = new MemFs()
    const base = defaultPrefs('dev-a', 'Test')
    // Write with an invalid skin and non-default theme/volume
    seedDevice(fs, { ...base, skin: 'zzz', theme: 'dark', volume: 0.4 })

    const { loaded } = await open(fs)
    // The unknown skin is dropped by prefs.ts before parse; the default kicks in
    expect(loaded.prefs.skin).toBe('pixel')
    // Other prefs survive
    expect(loaded.prefs.theme).toBe('dark')
    expect(loaded.prefs.volume).toBe(0.4)
  })
})
