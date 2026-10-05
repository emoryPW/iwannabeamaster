// Seed documents for the end-to-end tests and `npm run seed-save` (loaded through loadTs, never bundled).
import { createDemoWorld } from '@core/demo'
import { createStore } from '@core/store'
import { createHash } from 'node:crypto'
import { toSaveFile } from '@core/sync'
import { emptyDocState, makeCtx } from '@shared/testing'
import type { Lang, SaveData, SaveFile, Session } from '@shared/types'

export type Preset = 'demo' | 'near100'

export interface SeedOptions {
  preset: Preset
  /** Epoch ms of "now"; sessions are placed before it. */
  now: number
  lang?: Lang
  /** Minutes east of UTC of the machine that will open the save. */
  tzOffsetMin?: number
}

export const E2E_DEVICE = 'e2e-device'
const DAY = 86_400_000
const HOUR = 3_600_000

/** One mastery from the AI template with 99.75 h of credited practice: a 30-minute entry unlocks HOURS_100. */
function near100(now: number, lang: Lang, tz: number): SaveData {
  const ctx = makeCtx({ now, tz, deviceId: E2E_DEVICE, idPrefix: 'seed-' })
  const store = createStore(emptyDocState({ deviceId: E2E_DEVICE, clock: now }), ctx)
  const created = store.execute({ t: 'mastery.create', title: 'AI', templateId: 'ai', lang })
  if (!created.ok) throw new Error(`mastery.create: ${created.code}`)
  const base = store.toSaveData()
  const leaf = base.nodes.find((n) => n.title === (lang === 'en' ? 'Linear algebra' : '线性代数'))
  if (!leaf) throw new Error('template leaf not found')
  const sessions: Session[] = []
  for (let i = 1; i <= 10; i++) {
    const startedAt = now - i * DAY - 6 * HOUR
    const minutes = i === 10 ? 585 : 600 // 9 x 10 h + 9.75 h = 99.75 h
    sessions.push({
      id: `seed-s${i}`,
      createdAt: startedAt,
      updatedAt: startedAt,
      updatedBy: E2E_DEVICE,
      deletedAt: null,
      nodeId: leaf.id,
      startedAt,
      durationSec: minutes * 60,
      tzOffsetMin: tz,
      source: 'timer',
      credit: 'full',
      note: '',
      runId: `seed-run-${i}`,
      flags: {}
    })
  }
  store.adopt({ ...base, sessions })
  store.reconcileDerived()
  return store.toSaveData()
}

export function buildSeed(opts: SeedOptions): SaveData {
  const lang = opts.lang ?? 'en'
  const tz = opts.tzOffsetMin ?? 0
  if (opts.preset === 'near100') return near100(opts.now, lang, tz)
  const world = createDemoWorld({ lang, now: opts.now, scale: 'normal', tzOffsetMin: tz })
  const ctx = makeCtx({ now: opts.now, tz, deviceId: world.deviceId, idPrefix: 'seed-' })
  const store = createStore(world, ctx)
  store.reconcileDerived()
  return store.toSaveData()
}

export const sha256Hex = (text: string): string => createHash('sha256').update(text).digest('hex')

export function buildSaveFile(opts: SeedOptions): SaveFile {
  const data = buildSeed(opts)
  return toSaveFile({ ...data, writeSeq: 1, savedAt: opts.now }, sha256Hex)
}
