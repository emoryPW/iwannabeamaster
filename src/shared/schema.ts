// zod 4 schemas: the source of truth for bounds (PLAN 5.1, 5.9). Integers only.
import { z } from 'zod'
import {
  LABEL_MAX,
  MAX_BASELINE_SEC,
  MAX_DAY,
  MAX_SEGMENT_SEC,
  MAX_STARTED_AT,
  MASTERY_TITLE_MIN,
  MIN_DAY,
  MIN_STARTED_AT,
  NOTE_MAX,
  PLAN_MAX_MIN,
  PLAN_MAX_REPEAT,
  PLAN_MAX_WEEKS,
  PLAN_NOTE_MAX,
  PROMPT_AFTER_HOURS_MAX,
  PROMPT_AFTER_HOURS_MIN,
  ROOT_TARGET_MIN,
  TITLE_MAX,
  UI_SCALE_MAX,
  UI_SCALE_MIN,
  WHY_MAX
} from './constants'
import type { Command, StoreCommand } from './contract'
import { ID_MAX_LEN, isId } from './ids'
import type { Result } from './result'
import { err, ok } from './result'
import {
  ACCESSORY_IDS,
  DEFAULT_COSMETICS,
  FACE_IDS,
  HAIR_IDS,
  HEADWEAR_IDS,
  SKIN_IDS
} from './cosmetics'
import { DEFAULT_SKIN, SKINS } from './skins'
import type {
  Benchmark,
  DevicePrefs,
  GoalNode,
  PlanBlock,
  SaveData,
  SaveFile,
  Session,
  Settings,
  UnlockRecord
} from './types'
import { STAT_NAMES } from './types'

const int = z.number().int()
const nonNeg = int.min(0)
const MAX_TIME = 8_640_000_000_000_000 // epoch ms range of Date
const epoch = int.min(0).max(MAX_TIME)
const startedAt = int.min(MIN_STARTED_AT).max(MAX_STARTED_AT - 1)
const text = (max: number): z.ZodString => z.string().max(max)
const title = z.string().min(1).max(TITLE_MAX)
const storedTitle = z.string().max(TITLE_MAX)
const masteryTitle = z.string().min(MASTERY_TITLE_MIN).max(TITLE_MAX)

export const IdSchema = z
  .string()
  .refine(isId, { error: `id: 1-${ID_MAX_LEN} chars of A-Za-z0-9_.:-` })
const id = IdSchema

function validDay(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (!m) return false
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const t = Date.UTC(y, mo - 1, d)
  const back = new Date(t)
  return (
    back.getUTCFullYear() === y &&
    back.getUTCMonth() === mo - 1 &&
    back.getUTCDate() === d &&
    s >= MIN_DAY &&
    s <= MAX_DAY
  )
}
/** A real calendar date from 2000-01-01 to 2100-12-31, 'YYYY-MM-DD'. */
export const DayKeySchema = z.string().refine(validDay, { error: 'invalid day' })

const dayStartHour = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6)
])
const color = z.string().min(1).max(32)
const targetMin = int.min(1).max(ROOT_TARGET_MIN)
const startMin = int.min(0).max(1439)
const plannedMin = int.min(1).max(PLAN_MAX_MIN)
const planNote = text(PLAN_NOTE_MAX)
const durationSec = int.min(1).max(MAX_SEGMENT_SEC)
const lang = z.enum(['en', 'zh-CN'])
const weekday = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7)
])

const syncable = {
  id,
  createdAt: epoch,
  updatedAt: epoch,
  updatedBy: id,
  deletedAt: epoch.nullable()
}

export const GoalNodeSchema: z.ZodType<GoalNode> = z
  .strictObject({
    ...syncable,
    masteryId: id,
    parentId: id.nullable(),
    title: storedTitle,
    note: text(NOTE_MAX),
    targetMin,
    sortKey: z.number().finite(),
    color: color.nullable(),
    archivedAt: epoch.nullable(),
    doneAt: epoch.nullable(),
    fromTemplate: z.boolean(),
    origin: z.enum(['template', 'user'])
  })
  .refine((n) => n.deletedAt !== null || n.title.length >= 1, {
    path: ['title'],
    error: 'title is empty on a live node'
  })

export const SessionSchema: z.ZodType<Session> = z
  .strictObject({
    ...syncable,
    nodeId: id,
    startedAt,
    durationSec: int.min(1).max(MAX_BASELINE_SEC),
    tzOffsetMin: int.min(-1440).max(1440),
    source: z.enum(['timer', 'manual', 'baseline', 'import']),
    credit: z.enum(['full', 'progress']),
    note: text(NOTE_MAX),
    runId: id.nullable(),
    flags: z.strictObject({
      recovered: z.literal(true).optional(),
      autoCapped: z.literal(true).optional(),
      overlap: z.literal(true).optional(),
      clockSkew: z.literal(true).optional(),
      edited: z.literal(true).optional(),
      reassign: z.strictObject({ from: id, batch: epoch }).optional()
    })
  })
  .refine((s) => s.source === 'baseline' || s.durationSec <= MAX_SEGMENT_SEC, {
    path: ['durationSec'],
    error: `durationSec above ${MAX_SEGMENT_SEC} outside a baseline`
  })

export const BenchmarkSchema: z.ZodType<Benchmark> = z
  .strictObject({
    ...syncable,
    nodeId: id,
    label: z.string().max(LABEL_MAX),
    thresholdMin: targetMin,
    targetDate: DayKeySchema.nullable(),
    creditedAtCreationSec: nonNeg,
    reachedAt: epoch.nullable()
  })
  .refine((b) => b.deletedAt !== null || b.label.length >= 1, {
    path: ['label'],
    error: 'label is empty on a live benchmark'
  })

export const PlanBlockSchema: z.ZodType<PlanBlock> = z.strictObject({
  ...syncable,
  nodeId: id,
  day: DayKeySchema,
  startMin: startMin.nullable(),
  plannedMin,
  note: planNote,
  doneAt: epoch.nullable(),
  batchId: id.nullable()
})

export const UnlockRecordSchema: z.ZodType<UnlockRecord> = z.strictObject({
  key: z.string().min(1).max(100),
  unlockedAt: epoch,
  metric: z.string().min(1).max(100),
  value: nonNeg,
  steamSyncedAt: epoch.nullable(),
  origin: z.enum(['local', 'steam'])
})

export const SettingsSchema: z.ZodType<Settings> = z.strictObject({
  dayStartHour,
  dailyTargetMin: int.min(1).max(1440),
  promptAfterHours: int.min(PROMPT_AFTER_HOURS_MIN).max(PROMPT_AFTER_HOURS_MAX),
  updatedAt: epoch,
  updatedBy: id
})

const prefsShape = {
  deviceName: text(TITLE_MAX),
  language: z.enum(['auto', 'en', 'zh-CN']),
  theme: z.enum(['system', 'light', 'dark']),
  uiScale: z.number().min(UI_SCALE_MIN).max(UI_SCALE_MAX),
  reduceMotion: z.enum(['system', 'on', 'off']),
  sound: z.boolean(),
  volume: z.number().min(0).max(1),
  quiet: z.boolean(),
  resultsMode: z.enum(['events', 'always', 'never']),
  lastNodeId: id.nullable(),
  skin: z.enum(SKINS),
  readableText: z.boolean(),
  flashyOutline: z.boolean(),
  avatarFace: z.enum(FACE_IDS),
  avatarHair: z.enum(HAIR_IDS),
  avatarSkin: z.enum(SKIN_IDS),
  avatarAccessory: z.enum(ACCESSORY_IDS),
  avatarHeadwear: z.enum(HEADWEAR_IDS)
}
export const DevicePrefsSchema: z.ZodType<DevicePrefs> = z.strictObject({
  deviceId: id,
  ...prefsShape,
  skin: z.enum(SKINS).default(DEFAULT_SKIN),
  readableText: z.boolean().default(false),
  flashyOutline: z.boolean().default(false),
  avatarFace: z.enum(FACE_IDS).default(DEFAULT_COSMETICS.face),
  avatarHair: z.enum(HAIR_IDS).default(DEFAULT_COSMETICS.hair),
  avatarSkin: z.enum(SKIN_IDS).default(DEFAULT_COSMETICS.skin),
  avatarAccessory: z.enum(ACCESSORY_IDS).default(DEFAULT_COSMETICS.accessory),
  avatarHeadwear: z.enum(HEADWEAR_IDS).default('rank')
})
const PrefsPatchSchema = z.strictObject(prefsShape).partial()

const statName = z.enum(STAT_NAMES)

export const SaveDataSchema: z.ZodType<SaveData> = z.strictObject({
  deviceId: id,
  writeSeq: nonNeg,
  savedAt: epoch,
  clock: epoch,
  nodes: z.array(GoalNodeSchema),
  sessions: z.array(SessionSchema),
  benchmarks: z.array(BenchmarkSchema),
  planBlocks: z.array(PlanBlockSchema),
  unlocks: z.array(UnlockRecordSchema),
  highWater: z.partialRecord(statName, nonNeg),
  marks: z.record(z.string().min(1).max(100), nonNeg),
  settings: SettingsSchema,
  devices: z.record(id, z.strictObject({ name: text(TITLE_MAX), lastSeenAt: epoch }))
})

export const SaveFileSchema: z.ZodType<SaveFile> = z.strictObject({
  format: z.literal('iwbam-save'),
  schemaVersion: z.literal(1),
  checksum: z.string().min(1).max(128),
  data: SaveDataSchema
})

function describeIssue(e: z.ZodError): Record<string, string | number> {
  const first = e.issues[0]
  return {
    path: first ? first.path.map(String).join('.') : '',
    message: first ? first.message : 'invalid',
    issues: e.issues.length
  }
}

/** Whole-file validation: one bad record rejects the file (IMPORT_INVALID). The checksum is verified by persistence. */
export function parseSaveFile(input: unknown): Result<SaveFile> {
  const r = SaveFileSchema.safeParse(input)
  return r.success ? ok(r.data) : err('IMPORT_INVALID', describeIssue(r.error))
}

const optId = id.nullable().optional()
const noteOpt = text(NOTE_MAX).optional()

const storeCommands = [
  z.strictObject({
    t: z.literal('mastery.create'),
    title: masteryTitle,
    color: color.optional(),
    templateId: z.string().min(1).max(64).optional(),
    lang,
    baselineMin: int.min(1).max(ROOT_TARGET_MIN).optional(),
    why: text(WHY_MAX).optional()
  }),
  z.strictObject({
    t: z.literal('node.create'),
    parentId: id,
    title,
    targetMin: targetMin.optional(),
    note: noteOpt,
    color: color.nullable().optional(),
    afterId: optId
  }),
  z.strictObject({
    t: z.literal('node.update'),
    id,
    title: title.optional(),
    note: noteOpt,
    targetMin: targetMin.optional(),
    color: color.nullable().optional()
  }),
  z.strictObject({ t: z.literal('node.move'), id, parentId: id, afterId: optId }),
  z.strictObject({ t: z.literal('node.reorder'), id, afterId: id.nullable() }),
  z.strictObject({ t: z.literal('node.archive'), id, archived: z.boolean() }),
  z.strictObject({ t: z.literal('node.setDone'), id, done: z.boolean() }),
  z.strictObject({
    t: z.literal('node.delete'),
    id,
    mode: z.enum(['reassign', 'cascade']),
    confirmTitle: text(TITLE_MAX).optional()
  }),
  z.strictObject({ t: z.literal('node.restore'), batch: epoch }),
  z.strictObject({
    t: z.literal('session.addManual'),
    nodeId: id,
    startedAt,
    durationSec,
    note: noteOpt
  }),
  z.strictObject({
    t: z.literal('session.addBaseline'),
    nodeId: id,
    durationSec: int.min(1).max(MAX_BASELINE_SEC),
    note: noteOpt
  }),
  z.strictObject({
    t: z.literal('session.update'),
    id,
    nodeId: id.optional(),
    startedAt: startedAt.optional(),
    durationSec: int.min(1).max(MAX_BASELINE_SEC).optional(), // source unknown here: the store answers TOO_LONG above MAX_SEGMENT_SEC for non-baseline
    note: noteOpt
  }),
  z.strictObject({ t: z.literal('session.delete'), id }),
  z.strictObject({ t: z.literal('session.restore'), id }),
  z.strictObject({
    t: z.literal('benchmark.create'),
    nodeId: id,
    label: z.string().min(1).max(LABEL_MAX),
    thresholdMin: targetMin,
    targetDate: DayKeySchema.nullable().optional()
  }),
  z.strictObject({
    t: z.literal('benchmark.update'),
    id,
    label: z.string().min(1).max(LABEL_MAX).optional(),
    thresholdMin: targetMin.optional(),
    targetDate: DayKeySchema.nullable().optional()
  }),
  z.strictObject({ t: z.literal('benchmark.delete'), id }),
  z.strictObject({ t: z.literal('benchmark.restore'), id }),
  z.strictObject({
    t: z.literal('plan.create'),
    nodeId: id,
    day: DayKeySchema,
    startMin: startMin.nullable().optional(),
    plannedMin,
    note: planNote.optional()
  }),
  z.strictObject({
    t: z.literal('plan.update'),
    id,
    nodeId: id.optional(),
    day: DayKeySchema.optional(),
    startMin: startMin.nullable().optional(),
    plannedMin: plannedMin.optional(),
    note: planNote.optional(),
    done: z.boolean().optional()
  }),
  z.strictObject({ t: z.literal('plan.delete'), id }),
  z.strictObject({
    t: z.literal('plan.restore'),
    ids: z.array(id).min(1).max(PLAN_MAX_REPEAT)
  }),
  z.strictObject({
    t: z.literal('plan.createRepeated'),
    nodeId: id,
    fromDay: DayKeySchema,
    weekdays: z
      .array(weekday)
      .min(1)
      .max(7)
      .refine((a) => new Set(a).size === a.length, { error: 'duplicate weekday' }),
    weeks: int.min(1).max(PLAN_MAX_WEEKS),
    startMin: startMin.nullable().optional(),
    plannedMin,
    note: planNote.optional()
  }),
  z.strictObject({
    t: z.literal('plan.deleteBatch'),
    batchId: id,
    fromDay: DayKeySchema.optional()
  }),
  z.strictObject({
    t: z.literal('settings.update'),
    dayStartHour: dayStartHour.optional(),
    dailyTargetMin: int.min(1).max(1440).optional(),
    promptAfterHours: int.min(PROMPT_AFTER_HOURS_MIN).max(PROMPT_AFTER_HOURS_MAX).optional()
  }),
  z.strictObject({ t: z.literal('meta.mark'), key: z.string().min(1).max(100) })
] as const

const timerCommands = [
  z.strictObject({
    t: z.literal('timer.start'),
    nodeId: id,
    mode: z.enum(['stopwatch', 'countdown']),
    targetSec: int.min(1).max(MAX_SEGMENT_SEC).optional()
  }),
  z.strictObject({ t: z.literal('timer.pause') }),
  z.strictObject({ t: z.literal('timer.resume') }),
  z.strictObject({ t: z.literal('timer.stop') }),
  z.strictObject({
    t: z.literal('timer.answerPrompt'),
    action: z.enum(['keep', 'stop', 'stopAt']),
    at: epoch.optional()
  })
] as const

/** Every Command of PLAN 5.9; `unlock.markSynced` is internal to main and is rejected here. */
export const CommandSchema = z.discriminatedUnion('t', [
  ...storeCommands,
  ...timerCommands,
  z.strictObject({ t: z.literal('prefs.update'), patch: PrefsPatchSchema }),
  z.strictObject({ t: z.literal('steam.retry') })
])

/** Compile-time proof that the schema output is assignable to the skeleton types. */
export type ParsedCommand = z.infer<typeof CommandSchema>
export const _commandCheck = (c: ParsedCommand): Command => c
export const _storeCheck = (c: Extract<ParsedCommand, { t: StoreCommand['t'] }>): StoreCommand => c

export const COMMAND_TAGS: readonly Command['t'][] = CommandSchema.options.map(
  (o) => o.shape.t.value
)

export function parseCommand(input: unknown): Result<Command> {
  const r = CommandSchema.safeParse(input)
  return r.success ? ok(r.data) : err('INVALID_INPUT', describeIssue(r.error))
}
