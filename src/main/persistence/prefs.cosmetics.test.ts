// Cosmetic appearance fields in device.json round-trip through the real persistence stack.
import { describe, expect, it } from 'vitest'
import { parseCommand } from '@shared/schema'
import type { AccessoryId } from '@shared/cosmetics'
import { defaultPrefs } from './files'
import { MemFs } from '../platform/memFs'
import { dirs, enc, open } from './testkit'

const devicePath = `${dirs.userData}/device.json`
const seed = (fs: MemFs, fields: Record<string, unknown>): void =>
  fs.seed(devicePath, enc(JSON.stringify(fields)))
const raw = async (fs: MemFs): Promise<Record<string, unknown>> =>
  JSON.parse(new TextDecoder().decode(await fs.readFile(devicePath))) as Record<string, unknown>

describe('cosmetic prefs', () => {
  it('defaults are the frozen selection', () => {
    const p = defaultPrefs('dev-a', 'T')
    expect([p.avatarFace, p.avatarHair, p.avatarSkin, p.avatarAccessory, p.avatarHeadwear]).toEqual(
      ['soft', 'side', 'warm', 'none', 'rank']
    )
  })
  it('an old device.json without the fields keeps other prefs and gets defaults', async () => {
    const fs = new MemFs()
    const old: Record<string, unknown> = {
      ...defaultPrefs('dev-a', 'T'),
      theme: 'dark',
      skin: 'pixel',
      volume: 0.2
    }
    for (const k of ['avatarFace', 'avatarHair', 'avatarSkin', 'avatarAccessory']) delete old[k]
    seed(fs, old)
    const { loaded } = await open(fs)
    expect(loaded.prefs).toMatchObject({
      theme: 'dark',
      volume: 0.2,
      avatarFace: 'soft',
      avatarAccessory: 'none'
    })
  })
  it('drops each unknown stored id individually and keeps valid siblings', async () => {
    const fs = new MemFs()
    seed(fs, {
      ...defaultPrefs('dev-a', 'T'),
      theme: 'dark',
      avatarFace: 'zzz',
      avatarHair: 'tied',
      avatarSkin: 7,
      avatarAccessory: 'gold-crown'
    })
    const { loaded } = await open(fs)
    expect(loaded.prefs).toMatchObject({
      theme: 'dark',
      avatarFace: 'soft',
      avatarHair: 'tied',
      avatarSkin: 'warm',
      avatarAccessory: 'none'
    })
  })
  it('round-trips a patch to disk and across reopen', async () => {
    const fs = new MemFs()
    const { repo } = await open(fs)
    const r = await repo.updatePrefs({
      avatarFace: 'masked',
      avatarHair: 'curly',
      avatarSkin: 'deep',
      avatarAccessory: 'silver-moon'
    })
    expect(r.ok).toBe(true)
    expect(await raw(fs)).toMatchObject({ avatarFace: 'masked', avatarAccessory: 'silver-moon' })
    const re = await open(fs)
    expect(re.loaded.prefs).toMatchObject({
      avatarFace: 'masked',
      avatarHair: 'curly',
      avatarSkin: 'deep',
      avatarAccessory: 'silver-moon'
    })
  })
  it('an unrelated or empty patch never resets the selection', async () => {
    const fs = new MemFs()
    const { repo } = await open(fs)
    await repo.updatePrefs({ avatarFace: 'calm', avatarAccessory: 'leaf-pin' })
    await repo.updatePrefs({ theme: 'dark' })
    await repo.updatePrefs({})
    expect(repo.getPrefs()).toMatchObject({
      avatarFace: 'calm',
      avatarAccessory: 'leaf-pin',
      theme: 'dark'
    })
  })
  it('rejects unknown ids in commands and in updatePrefs', async () => {
    const parsed = parseCommand({ t: 'prefs.update', patch: { avatarAccessory: 'zzz' } })
    expect(parsed.ok).toBe(false)
    expect(parseCommand({ t: 'prefs.update', patch: { avatarHair: 'short' } }).ok).toBe(true)
    const { repo } = await open(new MemFs())
    const r = await repo.updatePrefs({ avatarAccessory: 'zzz' as AccessoryId })
    expect(r).toMatchObject({ ok: false, code: 'INVALID_INPUT' })
  })
  it('stores a locked accessory unchanged (resolution happens at draw time)', async () => {
    const fs = new MemFs()
    const { repo } = await open(fs)
    const r = await repo.updatePrefs({ avatarAccessory: 'amethyst-orbit' })
    expect(r.ok).toBe(true)
    expect(repo.getPrefs().avatarAccessory).toBe('amethyst-orbit')
  })
  it('headwear: old file defaults to rank, unknown id is dropped alone, patches never reset it', async () => {
    const fs = new MemFs()
    const old: Record<string, unknown> = { ...defaultPrefs('dev-a', 'T'), volume: 0.2 }
    delete old.avatarHeadwear
    seed(fs, old)
    expect((await open(fs)).loaded.prefs).toMatchObject({ volume: 0.2, avatarHeadwear: 'rank' })
    const bad = new MemFs()
    seed(bad, { ...defaultPrefs('dev-a', 'T'), volume: 0.3, avatarHeadwear: 'crown' })
    expect((await open(bad)).loaded.prefs).toMatchObject({ volume: 0.3, avatarHeadwear: 'rank' })
    const { repo } = await open(new MemFs())
    expect((await repo.updatePrefs({ avatarHeadwear: 'none' })).ok).toBe(true)
    await repo.updatePrefs({ theme: 'dark' })
    await repo.updatePrefs({})
    expect(repo.getPrefs().avatarHeadwear).toBe('none')
    expect(parseCommand({ t: 'prefs.update', patch: { avatarHeadwear: 'crown' } }).ok).toBe(false)
    expect(parseCommand({ t: 'prefs.update', patch: { avatarHeadwear: 'none' } }).ok).toBe(true)
  })
  it('flashyOutline: old file defaults to false, patches persist and never reset it, non-boolean is rejected', async () => {
    const fs = new MemFs()
    const old: Record<string, unknown> = { ...defaultPrefs('dev-a', 'T'), volume: 0.2 }
    delete old.flashyOutline
    seed(fs, old)
    expect((await open(fs)).loaded.prefs).toMatchObject({ volume: 0.2, flashyOutline: false })
    const { repo } = await open(new MemFs())
    expect((await repo.updatePrefs({ flashyOutline: true })).ok).toBe(true)
    await repo.updatePrefs({ theme: 'dark' })
    expect(repo.getPrefs().flashyOutline).toBe(true)
    expect(parseCommand({ t: 'prefs.update', patch: { flashyOutline: 'yes' } }).ok).toBe(false)
    expect(parseCommand({ t: 'prefs.update', patch: { flashyOutline: true } }).ok).toBe(true)
  })
})
