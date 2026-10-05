// CSV export and import (PLAN 6.6): RFC 4180, UTF-8 BOM, an apostrophe before text cells that start with = + - @.
import { MAX_SEGMENT_SEC, MAX_STARTED_AT, MIN_STARTED_AT, NOTE_MAX } from '@shared/constants'
import { isId } from '@shared/ids'
import type { Ctx, GoalNode, Id, SaveData, Session } from '@shared/types'

export const CSV_BOM = String.fromCharCode(0xfeff)
export const CSV_PATH_SEP = ' / '
export const SESSIONS_HEADER = [
  'id',
  'mastery',
  'path',
  'started_at_iso',
  'duration_sec',
  'duration_min',
  'source',
  'credit',
  'tz_offset_min',
  'note'
] as const
export const GOALS_HEADER = ['id', 'path', 'target_min', 'rolled_min', 'progress_pct'] as const
export const MAX_CSV_ERRORS = 20

const DANGEROUS = /^'*[=+\-@]/
const ESCAPED = /^'+[=+\-@]/

/** A text cell: formula-looking text gets one apostrophe in front, then RFC 4180 quoting. */
export function csvText(s: string): string {
  const t = DANGEROUS.test(s) ? `'${s}` : s
  return /[",\r\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t
}

/** Reverse of the apostrophe rule in `csvText`. */
export function csvUntext(s: string): string {
  return ESCAPED.test(s) ? s.slice(1) : s
}

const line = (cells: readonly string[]): string => cells.join(',') + '\r\n'

function pathOf(nodes: ReadonlyMap<Id, GoalNode>, id: Id): GoalNode[] | null {
  const chain: GoalNode[] = []
  const seen = new Set<Id>()
  let cur: Id | null = id
  while (cur !== null) {
    if (seen.has(cur)) return null
    seen.add(cur)
    const n = nodes.get(cur)
    if (n === undefined) return null
    chain.unshift(n)
    cur = n.parentId
  }
  return chain
}

const titles = (chain: readonly GoalNode[]): string => chain.map((n) => n.title).join(CSV_PATH_SEP)

export function exportSessionsCsv(data: SaveData): string {
  const nodes = new Map(data.nodes.map((n) => [n.id, n]))
  const rows = [...data.sessions]
    .filter((s) => s.deletedAt === null)
    .sort((a, b) => a.startedAt - b.startedAt || (a.id < b.id ? -1 : 1))
  let out = CSV_BOM + line(SESSIONS_HEADER)
  for (const s of rows) {
    const chain = pathOf(nodes, s.nodeId)
    if (chain === null) continue
    out += line([
      csvText(s.id),
      csvText(chain[0]?.title ?? ''),
      csvText(titles(chain)),
      new Date(s.startedAt).toISOString(),
      String(s.durationSec),
      String(Math.round((s.durationSec / 60) * 100) / 100),
      s.source,
      s.credit,
      String(s.tzOffsetMin),
      csvText(s.note)
    ])
  }
  return out
}

/** `rolledSec(id)` is the node's rolled-up credited seconds (PLAN 5.2), supplied by the caller. */
export function exportGoalsCsv(data: SaveData, rolledSec: (id: Id) => number): string {
  const live = data.nodes.filter((n) => n.deletedAt === null)
  const kids = new Map<Id | null, GoalNode[]>()
  for (const n of live) {
    const parent = n.parentId !== null && live.some((p) => p.id === n.parentId) ? n.parentId : null
    kids.set(parent, [...(kids.get(parent) ?? []), n])
  }
  const order = (a: GoalNode, b: GoalNode): number =>
    a.sortKey - b.sortKey || (a.id < b.id ? -1 : 1)
  let out = CSV_BOM + line(GOALS_HEADER)
  const walk = (n: GoalNode, prefix: string): void => {
    const path = prefix === '' ? n.title : prefix + CSV_PATH_SEP + n.title
    const rolledMin = Math.floor(rolledSec(n.id) / 60)
    const pct = Math.round((rolledMin / n.targetMin) * 1000) / 10
    out += line([csvText(n.id), csvText(path), String(n.targetMin), String(rolledMin), String(pct)])
    for (const c of [...(kids.get(n.id) ?? [])].sort(order)) walk(c, path)
  }
  for (const r of [...(kids.get(null) ?? [])].sort(order)) walk(r, '')
  return out
}

/** RFC 4180 records with the 1-based physical line each starts on. Blank lines are skipped. */
export function parseCsv(
  text: string
): { rows: { line: number; cells: string[] }[] } | { error: { line: number; message: string } } {
  const src = text.startsWith(CSV_BOM) ? text.slice(1) : text
  const rows: { line: number; cells: string[] }[] = []
  let cells: string[] = []
  let cell = ''
  let quoted = false
  let wasQuoted = false
  let ln = 1
  let start = 1
  const endCell = (): void => {
    cells.push(cell)
    cell = ''
    wasQuoted = false
  }
  const endRow = (): void => {
    endCell()
    if (!(cells.length === 1 && cells[0] === '')) rows.push({ line: start, cells })
    cells = []
  }
  for (let i = 0; i < src.length; i++) {
    const c = src.charAt(i)
    if (quoted) {
      if (c === '"') {
        if (src.charAt(i + 1) === '"') {
          cell += '"'
          i++
        } else quoted = false
      } else {
        if (c === '\n') ln++
        cell += c
      }
    } else if (c === '"') {
      if (cell !== '' || wasQuoted) return { error: { line: ln, message: 'unexpected quote' } }
      quoted = true
      wasQuoted = true
    } else if (c === ',') {
      endCell()
    } else if (c === '\r' || c === '\n') {
      if (c === '\r' && src.charAt(i + 1) === '\n') i++
      endRow()
      ln++
      start = ln
    } else {
      if (wasQuoted) return { error: { line: ln, message: 'text after closing quote' } }
      cell += c
    }
  }
  if (quoted) return { error: { line: start, message: 'unterminated quote' } }
  if (cell !== '' || cells.length > 0 || wasQuoted) endRow()
  return { rows }
}

export interface CsvSessionRow {
  line: number
  /** The exported `id` column, when present; a re-import skips rows whose id is already a session. */
  id?: string
  path: string
  startedAt: number
  durationSec: number
  tzOffsetMin: number
  note: string
}
export interface CsvError {
  line: number
  column: string
  message: string
}
/** `notices` lists rows skipped on purpose (baseline rows are not importable). */
export type CsvResult<T> =
  { ok: true; value: T; notices?: CsvError[] } | { ok: false; errors: CsvError[] }

const ISO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?Z$/

function parseStartedAt(s: string): number | null {
  const m = ISO.exec(s)
  if (!m) return null
  const [y, mo, d, h, mi, se] = [1, 2, 3, 4, 5, 6].map((i) => Number(m[i]))
  const ms = Date.UTC(y ?? 0, (mo ?? 1) - 1, d, h, mi, se)
  const back = new Date(ms)
  if (Number.isNaN(ms) || back.getUTCMonth() !== (mo ?? 1) - 1 || back.getUTCDate() !== d)
    return null
  if ((h ?? 0) > 23 || (mi ?? 0) > 59 || (se ?? 0) > 59) return null
  return ms
}

/**
 * Parse `sessions.csv` into rows that satisfy the 5.1 bounds (duration 1 to 43,200 s, start between 2000 and
 * 2100, offset within a day, note at most 2,000). All or nothing: any bad row gives line-numbered errors.
 */
export function parseSessionsCsv(text: string): CsvResult<CsvSessionRow[]> {
  const parsed = parseCsv(text)
  if ('error' in parsed) return { ok: false, errors: [{ ...parsed.error, column: '' }] }
  const [head, ...body] = parsed.rows
  if (head === undefined)
    return { ok: false, errors: [{ line: 1, column: '', message: 'empty file' }] }
  const names = head.cells.map((c) => c.trim().toLowerCase())
  const col = (n: string): number => names.indexOf(n)
  const errors: CsvError[] = []
  for (const n of ['path', 'started_at_iso', 'duration_sec']) {
    if (col(n) < 0) errors.push({ line: head.line, column: n, message: 'missing column' })
  }
  if (errors.length > 0) return { ok: false, errors }

  const rows: CsvSessionRow[] = []
  const notices: CsvError[] = []
  for (const r of body) {
    if (errors.length >= MAX_CSV_ERRORS) break
    const fail = (column: string, message: string): void => {
      if (errors.length < MAX_CSV_ERRORS) errors.push({ line: r.line, column, message })
    }
    if (r.cells.length !== names.length) {
      fail('', `expected ${names.length} columns, found ${r.cells.length}`)
      continue
    }
    const get = (n: string): string => (r.cells[col(n)] ?? '').trim()
    if (col('source') >= 0 && get('source').toLowerCase() === 'baseline') {
      notices.push({ line: r.line, column: 'source', message: 'baseline rows are not imported' })
      continue
    }
    const idCell = col('id') < 0 ? '' : csvUntext(r.cells[col('id')] ?? '').trim()
    const path = csvUntext(r.cells[col('path')] ?? '').trim()
    const startedMs = parseStartedAt(get('started_at_iso'))
    const dur = get('duration_sec')
    const tz = col('tz_offset_min') < 0 ? '' : get('tz_offset_min')
    const note = col('note') < 0 ? '' : csvUntext(r.cells[col('note')] ?? '')
    const before = errors.length
    if (path === '') fail('path', 'empty')
    const startedAt = startedMs === null ? null : Math.floor(startedMs / 1000) * 1000
    if (startedAt === null) fail('started_at_iso', 'not an ISO UTC time')
    else if (startedAt < MIN_STARTED_AT || startedAt >= MAX_STARTED_AT) {
      fail('started_at_iso', 'outside 2000-01-01 to 2100-01-01')
    }
    const durationSec = /^\d+$/.test(dur) ? Number(dur) : 0
    if (durationSec < 1 || durationSec > MAX_SEGMENT_SEC) {
      fail('duration_sec', `must be an integer from 1 to ${MAX_SEGMENT_SEC}`)
    }
    const tzOffsetMin = tz === '' ? 0 : /^-?\d+$/.test(tz) ? Number(tz) : Number.NaN
    if (!(Math.abs(tzOffsetMin) <= 1440))
      fail('tz_offset_min', 'must be an integer from -1440 to 1440')
    if (note.length > NOTE_MAX) fail('note', `longer than ${NOTE_MAX}`)
    if (errors.length === before && startedAt !== null) {
      rows.push({
        line: r.line,
        ...(isId(idCell) ? { id: idCell } : {}),
        path,
        startedAt,
        durationSec,
        tzOffsetMin,
        note
      })
    }
  }
  if (errors.length === 0 && rows.length === 0 && notices.length === 0) {
    return { ok: false, errors: [{ line: head.line, column: '', message: 'no rows' }] }
  }
  if (errors.length > 0) return { ok: false, errors }
  return notices.length > 0 ? { ok: true, value: rows, notices } : { ok: true, value: rows }
}

/**
 * Turn parsed rows into `source: 'import'`, `credit: 'progress'` sessions on the live node whose path
 * (titles from the root joined by " / ") matches. A row keeps its exported `id`; rows whose `id` is in `existingSessionIds` (tombstones included) are skipped, so
 * re-importing an export is a no-op. All or nothing; an unknown or ambiguous path names its line.
 */
export function sessionsFromCsvRows(
  rows: readonly CsvSessionRow[],
  nodes: readonly GoalNode[],
  ctx: Ctx,
  existingSessionIds: ReadonlySet<Id>
): CsvResult<Session[]> {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const byPath = new Map<string, Id[]>()
  for (const n of nodes) {
    if (n.deletedAt !== null) continue
    const chain = pathOf(byId, n.id)
    if (chain === null || chain.some((c) => c.deletedAt !== null)) continue
    const key = titles(chain)
    byPath.set(key, [...(byPath.get(key) ?? []), n.id])
  }
  const errors: CsvError[] = []
  const out: Session[] = []
  const seen = new Set<Id>()
  for (const r of rows) {
    if (r.id !== undefined && existingSessionIds.has(r.id)) continue // already imported or still present
    if (r.id !== undefined) {
      if (seen.has(r.id)) {
        if (errors.length < MAX_CSV_ERRORS) {
          errors.push({ line: r.line, column: 'id', message: 'duplicate id in this file' })
        }
        continue
      }
      seen.add(r.id)
    }
    const ids = byPath.get(r.path)
    const nodeId = ids?.length === 1 ? ids[0] : undefined
    if (nodeId === undefined) {
      if (errors.length < MAX_CSV_ERRORS) {
        errors.push({
          line: r.line,
          column: 'path',
          message: ids === undefined ? 'no such goal' : 'ambiguous goal'
        })
      }
      continue
    }
    const stamp = ctx.stamp()
    out.push({
      id: r.id ?? ctx.newId(),
      createdAt: ctx.now(),
      updatedAt: stamp,
      updatedBy: ctx.deviceId,
      deletedAt: null,
      nodeId,
      startedAt: r.startedAt,
      durationSec: r.durationSec,
      tzOffsetMin: r.tzOffsetMin,
      source: 'import',
      credit: 'progress',
      note: r.note,
      runId: null,
      flags: {}
    })
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, value: out }
}
