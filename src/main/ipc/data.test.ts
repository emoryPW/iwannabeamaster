import { describe, expect, it } from 'vitest'
import { IMPORT_MAX_BYTES } from '@shared/constants'
import { encodeSave } from '../persistence/files'
import { onDisk } from '../persistence/testkit'
import { makeIpcRig } from './testkit'

const create = { t: 'mastery.create', title: 'AI', lang: 'en', templateId: 'ai' } as const
const text = (b: Uint8Array): string => new TextDecoder().decode(b)

describe('IPC-03 data:export', () => {
  it('writes JSON and CSV to the chosen target, and a cancelled dialog is a null path', async () => {
    const r = await makeIpcRig()
    await r.must({ ...create, baselineMin: 60 })
    await r.fs.mkdir('/exports')
    await r.fs.mkdir('/exports/csv')
    r.dialogAnswers.target = '/exports/save.json'
    expect(await r.invoke('data:export', { format: 'json' })).toEqual({
      ok: true,
      value: { path: '/exports/save.json' }
    })
    expect(text(await r.fs.readFile('/exports/save.json'))).toContain('"nodes"')
    r.dialogAnswers.target = '/exports/csv'
    expect(await r.invoke('data:export', { format: 'csv' })).toMatchObject({ ok: true })
    expect(text(await r.fs.readFile('/exports/csv/sessions.csv'))).toContain('duration_sec')
    expect(text(await r.fs.readFile('/exports/csv/goals.csv'))).toContain('AI')
    r.dialogAnswers.target = null
    expect(await r.invoke('data:export', { format: 'json' })).toEqual({
      ok: true,
      value: { path: null }
    })
    expect(await r.invoke('data:export', { format: 'xml' })).toMatchObject({
      code: 'INVALID_INPUT'
    })
  })

  it('reports a failed write', async () => {
    const r = await makeIpcRig()
    r.fs.failNext('writeFile', 'ENOSPC', 50)
    expect(await r.invoke('data:export', { format: 'json' })).toMatchObject({
      ok: false,
      code: 'STORAGE'
    })
  })
})

describe('IPC-04 data:import', () => {
  it('merges a JSON save and adopts it, with an imported notice', async () => {
    const donor = await makeIpcRig()
    await donor.must({ ...create, baselineMin: 60 })
    const json = text(encodeSave(donor.store.toSaveData()))
    const r = await makeIpcRig()
    const res = await r.invoke('data:import', { kind: 'json', mode: 'merge', text: json })

    expect(res).toMatchObject({ ok: true })
    expect(r.store.state().nodes.size).toBeGreaterThan(0)
    expect(r.staged.size).toBe(0)
    expect(r.sent.some((s) => s.ev === 'app:notice')).toBe(true)
    expect((await onDisk(r.fs)).nodes.length).toBeGreaterThan(0)
  })

  it('needs the typed confirmation for replace and writes pre-destructive first', async () => {
    const donor = await makeIpcRig()
    await donor.must({ ...create, baselineMin: 60 })
    const json = text(encodeSave(donor.store.toSaveData()))
    const r = await makeIpcRig()
    await r.must({ t: 'mastery.create', title: 'Mine', lang: 'en', baselineMin: 30 })
    r.dialogAnswers.confirm = false
    expect(
      await r.invoke('data:import', { kind: 'json', mode: 'replace', text: json })
    ).toMatchObject({
      code: 'CONFIRM_MISMATCH'
    })
    expect([...r.store.state().nodes.values()].every((n) => n.title === 'Mine')).toBe(true)
    r.dialogAnswers.confirm = true
    const res = await r.invoke('data:import', { kind: 'json', mode: 'replace', text: json })
    expect(res).toMatchObject({ ok: true })
    expect((await r.repo.listBackups()).some((b) => b.name.startsWith('pre-destructive-'))).toBe(
      true
    )
    const live = [...r.store.state().nodes.values()].filter((n) => n.deletedAt === null)
    expect(live.some((n) => n.title === 'Mine')).toBe(false)
  })

  it('rejects bad JSON, bad requests, oversize text and CSV replace', async () => {
    const r = await makeIpcRig()
    expect(
      await r.invoke('data:import', { kind: 'json', mode: 'merge', text: '{nope' })
    ).toMatchObject({
      code: 'IMPORT_INVALID'
    })
    expect(r.staged.size).toBe(0)
    expect(await r.invoke('data:import', { kind: 'json' })).toMatchObject({ code: 'INVALID_INPUT' })
    expect(
      await r.invoke('data:import', {
        kind: 'json',
        mode: 'merge',
        text: 'x'.repeat(IMPORT_MAX_BYTES + 1)
      })
    ).toMatchObject({ code: 'IMPORT_INVALID' })
    expect(
      await r.invoke('data:import', { kind: 'csv', mode: 'replace', text: 'a' })
    ).toMatchObject({
      code: 'INVALID_INPUT'
    })
  })

  it('imports sessions from CSV all or nothing and ignores a re-import', async () => {
    const r = await makeIpcRig()
    await r.must({ ...create, baselineMin: 60 })
    const csv = [
      'path,started_at_iso,duration_sec,tz_offset_min,note',
      'AI / Math,2026-02-01T10:00:00Z,1800,0,hello'
    ].join('\n')
    const ok = await r.invoke('data:import', { kind: 'csv', mode: 'merge', text: csv })
    expect(ok).toMatchObject({ ok: true, value: { sessions: 1 } })
    const imported = [...r.store.state().sessions.values()].filter((s) => s.source === 'import')
    expect(imported).toHaveLength(1)
    expect((await onDisk(r.fs)).sessions.filter((s) => s.source === 'import')).toHaveLength(1)
    const bad = await r.invoke('data:import', {
      kind: 'csv',
      mode: 'merge',
      text: 'path,started_at_iso,duration_sec\nAI / Nowhere,2026-02-01T10:00:00Z,60'
    })
    expect(bad).toMatchObject({ ok: false, code: 'IMPORT_INVALID', detail: { line: 2 } })
    const garbage = await r.invoke('data:import', { kind: 'csv', mode: 'merge', text: 'zzz' })
    expect(garbage).toMatchObject({ ok: false, code: 'IMPORT_INVALID' })
    expect(
      [...r.store.state().sessions.values()].filter((s) => s.source === 'import')
    ).toHaveLength(1)
  })
})

describe('IPC-05 backups, restore and verify', () => {
  it('lists backups and restores one after a typed confirmation', async () => {
    const r = await makeIpcRig()
    const root = (await r.must({ ...create, baselineMin: 60 })).applied?.patch.nodes?.[0]
    await r.must({ t: 'node.delete', id: root?.id as string, mode: 'cascade', confirmTitle: 'AI' })
    const list = (await r.invoke('data:backups')) as { ok: true; value: { name: string }[] }
    expect(list.ok).toBe(true)
    const name = list.value.find((b) => b.name.startsWith('pre-destructive-'))?.name as string
    r.dialogAnswers.confirm = false
    expect(await r.invoke('data:restoreBackup', { name })).toMatchObject({
      code: 'CONFIRM_MISMATCH'
    })
    r.dialogAnswers.confirm = true
    expect(await r.invoke('data:restoreBackup', { name: '../evil' })).toMatchObject({ ok: false })
    expect(await r.invoke('data:restoreBackup', { name })).toEqual({ ok: true, value: null })
    const live = [...r.store.state().nodes.values()].filter((n) => n.deletedAt === null)
    expect(live.length).toBeGreaterThan(0)
    expect(r.sent.some((s) => s.ev === 'app:notice')).toBe(true)
    expect(await r.invoke('data:restoreBackup', {})).toMatchObject({ code: 'INVALID_INPUT' })
  })

  it('verifies the document', async () => {
    const r = await makeIpcRig()
    await r.must({ ...create, baselineMin: 60 })
    expect(await r.invoke('data:verify')).toMatchObject({ ok: true, value: { problems: [] } })
    const r2 = await makeIpcRig()
    const doc = r2.store.toSaveData()
    r2.deps.store.toSaveData = () => ({ ...doc, sessions: [{ ...makeBadSession() }] })
    const v = (await r2.invoke('data:verify')) as { value: { checked: number; problems: string[] } }
    expect(v.value.checked).toBe(1)
    expect(v.value.problems.length).toBeGreaterThan(0)
  })
})

function makeBadSession() {
  return {
    id: 's1',
    createdAt: 1,
    updatedAt: 1,
    updatedBy: 'dev-a',
    deletedAt: null,
    nodeId: 'missing',
    startedAt: 1,
    durationSec: 60,
    tzOffsetMin: 0,
    source: 'timer' as const,
    credit: 'full' as const,
    note: '',
    runId: null,
    flags: {}
  }
}
