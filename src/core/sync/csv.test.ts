import { describe, expect, it } from 'vitest'
import { makeCtx } from '@shared/testing'
import {
  csvText,
  csvUntext,
  exportGoalsCsv,
  exportSessionsCsv,
  parseCsv,
  parseSessionsCsv,
  sessionsFromCsvRows
} from './csv'
import { node, save, session, tree } from './testkit'

const T = Date.UTC(2026, 2, 1, 10, 0, 0)
const NASTY = [
  'plain',
  'a,b',
  'say "hi"',
  'two\nlines\r\nand CR',
  '=cmd|calc',
  '+1',
  '-2',
  '@x',
  "'=x",
  "''@y",
  '中文,笔记',
  ''
]

describe('IO-02 quoting, apostrophe and round trip', () => {
  it('csvText and csvUntext are inverse, also through the parser', () => {
    for (const note of NASTY) {
      const parsed = parseCsv(`x,${csvText(note)}\r\n`)
      const cell = 'rows' in parsed ? parsed.rows[0]?.cells[1] : undefined
      expect(csvUntext(cell ?? 'MISSING')).toBe(note)
    }
    expect(csvText('=cmd')).toBe("'=cmd")
    expect(csvText('-5')).toBe("'-5")
    expect(csvText('a,"b"')).toBe('"a,""b"""')
  })
  it('exports with BOM, CRLF, the header and numeric cells unprefixed', () => {
    const data = save({
      nodes: tree(),
      sessions: [
        session({
          id: 's1',
          nodeId: 'b',
          startedAt: T,
          durationSec: 90,
          tzOffsetMin: -300,
          note: '=1+1, "x"\n中文'
        })
      ]
    })
    const csv = exportSessionsCsv(data)
    expect(
      csv.startsWith(
        '﻿id,mastery,path,started_at_iso,duration_sec,duration_min,source,credit,tz_offset_min,note\r\n'
      )
    ).toBe(true)
    expect(csv).toContain(
      '2026-03-01T10:00:00.000Z,90,1.5,timer,full,-300,"\'=1+1, ""x""\n中文"\r\n'
    )
    expect(csv).toContain('Node m1 / Node a / Node b')
  })
  it('round-trips notes through export and parse and resolves the node by path', () => {
    const data = save({
      nodes: tree(),
      sessions: NASTY.map((note, i) =>
        session({
          id: `s${i}`,
          nodeId: i % 2 ? 'a' : 'b',
          startedAt: T + i * 7_200_000,
          durationSec: 60 + i,
          tzOffsetMin: i % 2 ? 480 : -300,
          note
        })
      )
    })
    const parsed = parseSessionsCsv(exportSessionsCsv(data))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.value.map((r) => r.note)).toEqual(NASTY)
    const ctx = makeCtx()
    const made = sessionsFromCsvRows(parsed.value, data.nodes, ctx, new Set())
    expect(made.ok).toBe(true)
    if (!made.ok) return
    expect(made.value.map((s) => [s.nodeId, s.durationSec, s.tzOffsetMin, s.startedAt])).toEqual(
      data.sessions.map((s) => [s.nodeId, s.durationSec, s.tzOffsetMin, s.startedAt])
    )
    expect(
      made.value.every(
        (s) => s.source === 'import' && s.credit === 'progress' && s.deletedAt === null
      )
    ).toBe(true)
  })
  it('skips tombstoned sessions and sessions of unknown nodes on export', () => {
    const data = save({
      nodes: tree(),
      sessions: [
        session({ id: 'd', nodeId: 'b', deletedAt: 5 }),
        session({ id: 'g', nodeId: 'ghost' })
      ]
    })
    expect(exportSessionsCsv(data).trim().split('\r\n')).toHaveLength(1)
  })
  it('exports goals with floored minutes and a percentage, in tree order', () => {
    const data = save({
      nodes: [
        node({ id: 'm1', parentId: null, title: 'Piano', targetMin: 600 }),
        node({ id: 'z', parentId: 'm1', title: '=Late', targetMin: 60, sortKey: 2 }),
        node({ id: 'y', parentId: 'm1', title: 'Early', targetMin: 60, sortKey: 1 }),
        node({ id: 'dead', parentId: 'm1', title: 'Gone', deletedAt: 3 })
      ]
    })
    const rolled = new Map([
      ['m1', 3659],
      ['y', 1800]
    ])
    const lines = exportGoalsCsv(data, (id) => rolled.get(id) ?? 0)
      .replace(/\r\n$/, '')
      .split('\r\n')
    expect(lines).toEqual([
      '\uFEFFid,path,target_min,rolled_min,progress_pct',
      'm1,Piano,600,60,10',
      'y,Piano / Early,60,30,50',
      'z,Piano / =Late,60,0,0'
    ])
  })
})

describe('parseCsv', () => {
  it('handles quotes, CRLF, blank lines, a missing final newline and line numbers', () => {
    const r = parseCsv('a,b\r\n"x\ny",2\n\nlast,"q""q"')
    expect(r).toEqual({
      rows: [
        { line: 1, cells: ['a', 'b'] },
        { line: 2, cells: ['x\ny', '2'] },
        { line: 5, cells: ['last', 'q"q'] }
      ]
    })
    expect(parseCsv('a,\n')).toEqual({ rows: [{ line: 1, cells: ['a', ''] }] })
    expect(parseCsv('')).toEqual({ rows: [] })
  })
  it('reports malformed quoting', () => {
    expect(parseCsv('a,"b')).toEqual({ error: { line: 1, message: 'unterminated quote' } })
    expect(parseCsv('x\nab"c')).toMatchObject({ error: { line: 2 } })
    expect(parseCsv('"a"b')).toMatchObject({ error: { line: 1 } })
  })
})

describe('IO-03 one bad row imports nothing and names its line', () => {
  const head = 'path,started_at_iso,duration_sec,tz_offset_min,note\n'
  const good = 'Piano / Scales,2026-03-01T10:00:00Z,600,0,ok\n'
  const errs = (csv: string) => {
    const r = parseSessionsCsv(csv)
    return r.ok ? null : r.errors
  }
  it('accepts good rows (optional columns, ms floored)', () => {
    const r = parseSessionsCsv(
      'path,started_at_iso,duration_sec\nP,2026-03-01T10:00:00.999Z,43200\n'
    )
    expect(r).toEqual({
      ok: true,
      value: [{ line: 2, path: 'P', startedAt: T, durationSec: 43200, tzOffsetMin: 0, note: '' }]
    })
  })
  it('names the line of the bad row and rejects the whole file', () => {
    expect(errs(head + good + good + 'Piano,2026-03-01T10:00:00Z,0,0,\n' + good)).toEqual([
      { line: 4, column: 'duration_sec', message: 'must be an integer from 1 to 43200' }
    ])
  })
  it.each([
    ['2026-03-01T10:00:00Z,43201', 'duration_sec'],
    ['2026-03-01T10:00:00Z,1.5', 'duration_sec'],
    ['2026-03-01T10:00:00Z,-5', 'duration_sec'],
    ['1999-12-31T23:59:59Z,60', 'started_at_iso'],
    ['2100-01-01T00:00:00Z,60', 'started_at_iso'],
    ['2026-02-30T10:00:00Z,60', 'started_at_iso'],
    ['2026-03-01T24:00:00Z,60', 'started_at_iso'],
    ['yesterday,60', 'started_at_iso']
  ])('rejects %s', (cells, column) => {
    expect(errs(`path,started_at_iso,duration_sec\nP,${cells}\n`)?.[0]).toMatchObject({
      line: 2,
      column
    })
  })
  it('rejects an offset, a long note, an empty path, a wrong cell count and bad structure', () => {
    expect(errs(head + 'P,2026-03-01T10:00:00Z,60,1441,\n')?.[0]?.column).toBe('tz_offset_min')
    expect(errs(head + 'P,2026-03-01T10:00:00Z,60,x,\n')?.[0]?.column).toBe('tz_offset_min')
    expect(errs(head + `P,2026-03-01T10:00:00Z,60,0,${'n'.repeat(2001)}\n`)?.[0]?.column).toBe(
      'note'
    )
    expect(errs(head + ',2026-03-01T10:00:00Z,60,0,\n')?.[0]?.column).toBe('path')
    expect(errs(head + 'P,2026-03-01T10:00:00Z\n')?.[0]).toMatchObject({ line: 2, column: '' })
    expect(errs('path,duration_sec\nP,60\n')?.map((e) => e.column)).toEqual(['started_at_iso'])
    expect(errs(head)?.[0]?.message).toBe('no rows')
    expect(errs('')?.[0]?.message).toBe('empty file')
    expect(errs('path,x\n"oops')?.[0]).toMatchObject({ line: 2 })
  })
  it('caps the error list', () => {
    const rows = Array.from({ length: 50 }, () => 'P,bad,60\n').join('')
    expect(errs(`path,started_at_iso,duration_sec\n${rows}`)).toHaveLength(20)
  })
  it('an unknown or ambiguous path fails resolution with its line, creating nothing', () => {
    const nodes = [...tree(), node({ id: 'a2', parentId: 'm1', title: 'Node a' })]
    const parsed = parseSessionsCsv(
      'path,started_at_iso,duration_sec\nNode m1 / Node a / Node b,2026-03-01T10:00:00Z,60\nNope,2026-03-01T10:00:00Z,60\nNode m1 / Node a,2026-03-01T10:00:00Z,60\n'
    )
    if (!parsed.ok) throw new Error('parse')
    const r = sessionsFromCsvRows(parsed.value, nodes, makeCtx(), new Set())
    expect(r).toEqual({
      ok: false,
      errors: [
        { line: 3, column: 'path', message: 'no such goal' },
        { line: 4, column: 'path', message: 'ambiguous goal' }
      ]
    })
  })
  it('rejects two rows sharing one id, naming the later line', () => {
    const parsed = parseSessionsCsv(
      'id,path,started_at_iso,duration_sec\nx1,Node m1 / Node a / Node b,2026-03-01T10:00:00Z,60\nx1,Node m1 / Node a / Node b,2026-03-02T10:00:00Z,900\n'
    )
    if (!parsed.ok) throw new Error('parse')
    expect(sessionsFromCsvRows(parsed.value, tree(), makeCtx(), new Set())).toEqual({
      ok: false,
      errors: [{ line: 3, column: 'id', message: 'duplicate id in this file' }]
    })
  })
  it('does not resolve onto a tombstoned goal', () => {
    const nodes = tree().map((n) => (n.id === 'a' ? { ...n, deletedAt: 5 } : n))
    const parsed = parseSessionsCsv(
      'path,started_at_iso,duration_sec\nNode m1 / Node a / Node b,2026-03-01T10:00:00Z,60\n'
    )
    if (!parsed.ok) throw new Error('parse')
    expect(sessionsFromCsvRows(parsed.value, nodes, makeCtx(), new Set()).ok).toBe(false)
  })
})

describe('re-importing the app own sessions.csv', () => {
  const data = save({
    nodes: tree(),
    sessions: [
      session({ id: 'x1', nodeId: 'b', startedAt: T, durationSec: 60 }),
      session({ id: 'x2', nodeId: 'a', startedAt: T + 7_200_000, durationSec: 90 }),
      session({ id: 'bl', nodeId: 'b', startedAt: T, source: 'baseline', durationSec: 50_000_000 })
    ]
  })
  it('skips baseline rows with a notice and rows whose id already exists', () => {
    const parsed = parseSessionsCsv(exportSessionsCsv(data))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.value.map((r) => r.id)).toEqual(['x1', 'x2'])
    expect(parsed.notices).toHaveLength(1)
    const ids = new Set(data.sessions.map((s) => s.id))
    const first = sessionsFromCsvRows(parsed.value, data.nodes, makeCtx(), ids)
    expect(first).toEqual({ ok: true, value: [] })
    const wiped = sessionsFromCsvRows(parsed.value, data.nodes, makeCtx(), new Set())
    expect(wiped.ok && wiped.value).toHaveLength(2)
  })
  it('importing twice keeps the session count', () => {
    const parsed = parseSessionsCsv(exportSessionsCsv(data))
    if (!parsed.ok) throw new Error('parse')
    let sessions = [...data.sessions.filter((s) => s.id === 'bl')]
    for (let i = 0; i < 2; i++) {
      const made = sessionsFromCsvRows(
        parsed.value,
        data.nodes,
        makeCtx(),
        new Set(sessions.map((s) => s.id))
      )
      if (!made.ok) throw new Error('import')
      sessions = [...sessions, ...made.value]
    }
    expect(sessions.filter((s) => s.id !== 'bl')).toHaveLength(2)
  })
})
