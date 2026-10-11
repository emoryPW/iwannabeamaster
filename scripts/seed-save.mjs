// seed-save: write a valid SaveFile (plus device.json) into a user-data directory.
// Usage: node scripts/seed-save.mjs --out <userDataDir> [--preset demo|near100] [--lang en|zh-CN]
//        [--now <epoch ms>] [--tz <minutes east of UTC>] [--corrupt]
// --corrupt also writes a gzip backup (backups/save.prev) and breaks the main file, for the recovery path.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { loadTs } from './lib/load-ts.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export function parseArgs(argv) {
  const opts = {
    preset: 'demo',
    lang: 'en',
    corrupt: false,
    now: Date.now(),
    tz: undefined,
    out: ''
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--') continue
    if (a === '--corrupt') opts.corrupt = true
    else if (a === '--out') opts.out = argv[++i] ?? ''
    else if (a === '--preset') opts.preset = argv[++i] ?? ''
    else if (a === '--lang') opts.lang = argv[++i] ?? ''
    else if (a === '--now') opts.now = Number(argv[++i])
    else if (a === '--tz') opts.tz = Number(argv[++i])
    else throw new Error(`unknown argument ${a}`)
  }
  if (!opts.out || !isAbsolute(opts.out)) throw new Error('--out <absolute directory> is required')
  if (!['demo', 'near100'].includes(opts.preset)) throw new Error(`unknown preset ${opts.preset}`)
  if (!['en', 'zh-CN'].includes(opts.lang)) throw new Error(`unknown language ${opts.lang}`)
  if (!Number.isFinite(opts.now)) throw new Error('--now must be a number')
  return opts
}

/** @returns {Promise<{ saveFile: string, deviceId: string }>} */
export async function seedSave(opts) {
  const { buildSaveFile } = await loadTs(join(root, 'tests/seed/seedWorld.ts'))
  const tz = opts.tz ?? -new Date(opts.now).getTimezoneOffset()
  const file = buildSaveFile({
    preset: opts.preset,
    now: opts.now,
    lang: opts.lang,
    tzOffsetMin: tz
  })
  const deviceId = file.data.deviceId
  const text = JSON.stringify(file)
  mkdirSync(join(opts.out, 'saves'), { recursive: true })
  const saveFile = join(opts.out, 'saves', `save-${deviceId}.json`)
  writeFileSync(saveFile, opts.corrupt ? text.slice(0, Math.floor(text.length / 2)) : text)
  if (opts.corrupt) {
    mkdirSync(join(opts.out, 'backups'), { recursive: true })
    writeFileSync(join(opts.out, 'backups', 'save.prev'), gzipSync(text))
  }
  const prefs = {
    deviceId,
    deviceName: 'e2e',
    language: opts.lang,
    theme: 'system',
    uiScale: 1,
    reduceMotion: 'system',
    sound: false,
    volume: 0.7,
    quiet: false,
    resultsMode: 'events',
    lastNodeId: null,
    skin: 'pixel',
    readableText: false,
    avatarFace: 'soft',
    avatarHair: 'side',
    avatarSkin: 'warm',
    avatarAccessory: 'none',
    avatarHeadwear: 'rank'
  }
  writeFileSync(join(opts.out, 'device.json'), JSON.stringify(prefs))
  return { saveFile, deviceId }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const res = await seedSave(parseArgs(process.argv.slice(2)))
    console.log(`seeded ${res.saveFile}`)
  } catch (err) {
    console.error(err instanceof Error ? err.message : err)
    process.exitCode = 1
  }
}
