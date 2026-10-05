// data:* channels (PLAN 4.4, 6.6): export, import, backups, restore, verify.
import { rollup } from '@core/tree/rollup'
import { parseSessionsCsv, sessionsFromCsvRows } from '@core/sync'
import { IMPORT_MAX_BYTES } from '@shared/constants'
import type { BackupInfo, ChannelReq, ChannelRes, ImportCounts } from '@shared/ipc'
import { err, ok, type Result } from '@shared/result'
import { SaveDataSchema } from '@shared/schema'
import type { DocState } from '@shared/types'
import { z } from 'zod'
import type { Hub } from './types'

const ImportReq = z.strictObject({
  kind: z.enum(['json', 'csv']),
  mode: z.enum(['merge', 'replace']),
  text: z.string()
})
const ExportReq = z.strictObject({ format: z.enum(['json', 'csv']) })
const RestoreReq = z.strictObject({ name: z.string().min(1).max(200) })

const live = (m: ReadonlyMap<string, { deletedAt: number | null }>): number => {
  let n = 0
  for (const e of m.values()) if (e.deletedAt === null) n++
  return n
}
const counts = (s: DocState): ImportCounts => ({
  nodes: live(s.nodes),
  sessions: live(s.sessions),
  benchmarks: live(s.benchmarks),
  planBlocks: live(s.planBlocks)
})
const delta = (a: ImportCounts, b: ImportCounts): ImportCounts => ({
  nodes: Math.max(0, b.nodes - a.nodes),
  sessions: Math.max(0, b.sessions - a.sessions),
  benchmarks: Math.max(0, b.benchmarks - a.benchmarks),
  planBlocks: Math.max(0, b.planBlocks - a.planBlocks)
})

export async function dataExport(hub: Hub, raw: unknown): Promise<ChannelRes<'data:export'>> {
  const p = ExportReq.safeParse(raw)
  if (!p.success) return err('INVALID_INPUT')
  const { dialogs, repo, store, now } = hub.deps
  const day = new Date(now()).toISOString().slice(0, 10)
  const name = p.data.format === 'json' ? `iwbam-save-${day}.json` : `iwbam-export-${day}`
  const path = await dialogs.pickExportTarget(p.data.format, name)
  if (path === null) return ok({ path: null })
  let r: Result<null>
  if (p.data.format === 'json') r = await repo.exportJson(path)
  else {
    const totals = rollup(store.state())
    r = await repo.exportCsv(path, (id) => totals.get(id)?.rolledSec ?? 0)
  }
  return r.ok ? ok({ path }) : r
}

/** Adopt a document the Repository already wrote: the Store follows, derived marks settle. */
function adoptWritten(hub: Hub, doc: Parameters<Hub['deps']['store']['adopt']>[0]): void {
  const { store, repo } = hub.deps
  store.adopt(doc)
  store.reconcileDerived()
  repo.schedule(store.toSaveData())
}

async function importCsv(hub: Hub, text: string): Promise<Result<ImportCounts>> {
  const { store, repo, ctx } = hub.deps
  if (repo.isReadonly) return err('READONLY')
  const parsed = parseSessionsCsv(text)
  if (!parsed.ok) {
    const first = parsed.errors[0]
    return err('IMPORT_INVALID', {
      line: first?.line ?? 0,
      column: first?.column ?? '',
      message: first?.message ?? '',
      errors: parsed.errors.length
    })
  }
  const state = store.state()
  const made = sessionsFromCsvRows(
    parsed.value,
    [...state.nodes.values()],
    ctx,
    new Set(state.sessions.keys())
  )
  if (!made.ok) {
    const first = made.errors[0]
    return err('IMPORT_INVALID', {
      line: first?.line ?? 0,
      column: first?.column ?? '',
      message: first?.message ?? '',
      errors: made.errors.length
    })
  }
  const added = made.value.length
  if (added > 0) {
    const local = store.toSaveData()
    const merged = store.mergeIn({ ...local, sessions: [...local.sessions, ...made.value] })
    if (!merged.ok) return merged
    const saved = await repo.flushSync(store.toSaveData())
    if (!saved.ok) return saved
  }
  return ok({ nodes: 0, sessions: added, benchmarks: 0, planBlocks: 0 })
}

async function importJson(hub: Hub, mode: 'merge' | 'replace', text: string) {
  const { store, repo, stage } = hub.deps
  const before = counts(store.state())
  const path = await stage.write(text)
  let r
  try {
    r = await repo.importJsonFile(path, mode, { confirmed: mode === 'replace' })
  } finally {
    await stage.remove(path).catch(() => undefined)
  }
  if (!r.ok) return r
  adoptWritten(hub, r.value)
  const after = counts(store.state())
  return ok(mode === 'replace' ? after : delta(before, after))
}

export async function dataImport(hub: Hub, raw: unknown): Promise<ChannelRes<'data:import'>> {
  const p = ImportReq.safeParse(raw)
  if (!p.success) return err('INVALID_INPUT')
  const { kind, mode, text } = p.data
  if (text.length > IMPORT_MAX_BYTES || new TextEncoder().encode(text).length > IMPORT_MAX_BYTES)
    return err('IMPORT_INVALID', { message: 'too large' })
  if (kind === 'csv' && mode === 'replace') return err('INVALID_INPUT')
  if (mode === 'replace') {
    if (!(await hub.deps.dialogs.confirmDestructive('replaceImport')))
      return err('CONFIRM_MISMATCH')
  }
  const r = kind === 'csv' ? await importCsv(hub, text) : await importJson(hub, mode, text)
  if (r.ok) hub.notice('imported', { ...r.value, mode })
  return r
}

export async function dataBackups(hub: Hub): Promise<Result<BackupInfo[]>> {
  return ok(await hub.deps.repo.listBackups())
}

export async function dataRestore(
  hub: Hub,
  raw: unknown
): Promise<ChannelRes<'data:restoreBackup'>> {
  const p = RestoreReq.safeParse(raw)
  if (!p.success) return err('INVALID_INPUT')
  const { dialogs, repo } = hub.deps
  if (!(await dialogs.confirmDestructive('restoreBackup', p.data.name)))
    return err('CONFIRM_MISMATCH')
  const r = await repo.restoreBackup(p.data.name, { confirmed: true })
  if (!r.ok) return r
  adoptWritten(hub, r.value)
  hub.notice('restored', { name: p.data.name })
  return ok(null)
}

export function dataVerify(hub: Hub): ChannelRes<'data:verify'> {
  const doc = hub.deps.store.toSaveData()
  const checked =
    doc.nodes.length + doc.sessions.length + doc.benchmarks.length + doc.planBlocks.length
  const parsed = SaveDataSchema.safeParse(doc)
  const problems = parsed.success
    ? []
    : parsed.error.issues.slice(0, 20).map((i) => `${i.path.join('.')}: ${i.message}`)
  const nodeIds = new Set(doc.nodes.map((n) => n.id))
  for (const s of doc.sessions) {
    if (!nodeIds.has(s.nodeId) && problems.length < 20)
      problems.push(`session ${s.id}: missing node`)
  }
  return ok({ checked, problems })
}

export type DataReq<K extends 'data:export' | 'data:import'> = ChannelReq<K>
