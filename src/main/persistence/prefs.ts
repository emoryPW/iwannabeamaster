// device.json: DevicePrefs, never synced (PLAN 6.1).
import { isId } from '@shared/ids'
import { DevicePrefsSchema } from '@shared/schema'
import { isAccessoryId, isFaceId, isHairId, isHeadwearId, isSkinId } from '@shared/cosmetics'
import { isSkin } from '@shared/skins'
import type { DevicePrefs, Id } from '@shared/types'
import { writeFileAtomic, type AtomicOpts } from '../platform/atomic'
import { errorCode, type FsPort } from '../platform/fsPort'
import { defaultPrefs, SAVE_RE } from './files'
import type { DeviceInfo } from './types'

const READ_DELAYS_MS = [50, 150]
const realSleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

/** The device id carried by the file name when exactly one `save-<id>.json` exists. */
async function soleSaveId(fs: FsPort, savesDir: string): Promise<Id | null> {
  return (await saveFiles(fs, savesDir)).sole
}

/** How many save files exist and, when exactly one does, the id its name carries. */
async function saveFiles(
  fs: FsPort,
  savesDir: string
): Promise<{ count: number; sole: Id | null }> {
  try {
    const names = (await fs.readdir(savesDir)).filter((n) => SAVE_RE.test(n))
    const only = names.length === 1 ? names[0] : undefined
    const id = only?.slice('save-'.length, -'.json'.length)
    return { count: names.length, sole: isId(id) ? id : null }
  } catch (e) {
    // -1: the directory could not be listed, so the number of devices is unknown.
    return { count: errorCode(e) === 'ENOENT' ? 0 : -1, sole: null }
  }
}

const COSMETIC_GUARDS: Record<string, (v: unknown) => boolean> = {
  avatarFace: isFaceId,
  avatarHair: isHairId,
  avatarSkin: isSkinId,
  avatarAccessory: isAccessoryId,
  avatarHeadwear: isHeadwearId
}

/** Delete each unknown stored cosmetic id individually so the rest of the prefs survive (the default applies). */
function dropUnknownCosmetics(raw: unknown): void {
  if (raw === null || typeof raw !== 'object') return
  const rec = raw as Record<string, unknown>
  for (const [key, ok] of Object.entries(COSMETIC_GUARDS)) {
    if (key in rec && !ok(rec[key])) delete rec[key]
  }
}

export interface LoadedPrefs {
  prefs: DevicePrefs
  /** device.json could not be read: the prefs are in-memory defaults and the file must not be overwritten. */
  volatile: boolean
  /** Volatile and the device id could not be recovered from the save file names. */
  ambiguous: boolean
}

export async function loadPrefs(
  fs: FsPort,
  path: string,
  info: DeviceInfo,
  newId: () => Id,
  atomic: AtomicOpts,
  warn: (m: string, d?: unknown) => void,
  savesDir?: string
): Promise<LoadedPrefs> {
  const sleep = atomic.sleep ?? realSleep
  let bytes: Uint8Array | null = null
  for (let i = 0; ; i++) {
    try {
      bytes = await fs.readFile(path)
      break
    } catch (e) {
      if (errorCode(e) === 'ENOENT') break
      if (i < READ_DELAYS_MS.length) {
        await sleep(READ_DELAYS_MS[i] ?? 100)
        continue
      }
      // Locked or unreadable: keep the identity, use in-memory defaults and never overwrite the file.
      warn('device.json unreadable; using in-memory defaults', e)
      // The stored identity is unknown: only a sole save file name vouches for one. Otherwise any id is a phantom.
      const sole = savesDir ? await soleSaveId(fs, savesDir) : null
      const id = sole ?? info.deviceId ?? newId()
      return { prefs: defaultPrefs(id, info.deviceName), volatile: true, ambiguous: sole === null }
    }
  }
  if (bytes !== null) {
    try {
      const raw: unknown = JSON.parse(new TextDecoder().decode(bytes))
      // Drop an unknown stored skin before parsing so the rest of the prefs survive a downgrade (SK 2.3).
      if (raw !== null && typeof raw === 'object' && 'skin' in raw) {
        const rec = raw as Record<string, unknown>
        if (!isSkin(rec.skin)) delete rec.skin
      }
      dropUnknownCosmetics(raw)
      const parsed = DevicePrefsSchema.safeParse(raw)
      if (parsed.success) return { prefs: parsed.data, volatile: false, ambiguous: false }
      warn('device.json invalid; using defaults', { path })
      const id = (raw as { deviceId?: unknown } | null)?.deviceId
      if (isId(id)) return await stored(fs, path, defaultPrefs(id, info.deviceName), atomic, warn)
    } catch (e) {
      warn('device.json unparseable; using defaults', e)
    }
    // A corrupt file never heals itself and holds nothing to protect, so a sole save file's id is stored again.
    const files = savesDir ? await saveFiles(fs, savesDir) : { count: 0, sole: null }
    if (files.sole !== null)
      return stored(fs, path, defaultPrefs(files.sole, info.deviceName), atomic, warn)
    // Several save files and no readable identity: any id would be a phantom device.
    if (files.count !== 0 && files.count !== 1) {
      return {
        prefs: defaultPrefs(info.deviceId ?? newId(), info.deviceName),
        volatile: true,
        ambiguous: true
      }
    }
  }
  return stored(fs, path, defaultPrefs(info.deviceId ?? newId(), info.deviceName), atomic, warn)
}

async function stored(
  fs: FsPort,
  path: string,
  prefs: DevicePrefs,
  atomic: AtomicOpts,
  warn: (m: string, d?: unknown) => void
): Promise<LoadedPrefs> {
  return { prefs: await store(fs, path, prefs, atomic, warn), volatile: false, ambiguous: false }
}

async function store(
  fs: FsPort,
  path: string,
  prefs: DevicePrefs,
  atomic: AtomicOpts,
  warn: (m: string, d?: unknown) => void
): Promise<DevicePrefs> {
  try {
    await writeFileAtomic(
      fs,
      path,
      new TextEncoder().encode(JSON.stringify(prefs, null, 2)),
      atomic
    )
  } catch (e) {
    warn('device.json not written', e)
  }
  return prefs
}

export function encodePrefs(prefs: DevicePrefs): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(prefs, null, 2))
}
