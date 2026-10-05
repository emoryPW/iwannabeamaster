import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseSaveFile } from '@shared/schema'
import { planBlock, node, session } from '@shared/testing'
import { resolveDirs } from '../platform/paths'
import { CrashError, NodeFs } from '../platform/fsPort'
import { MemFs } from '../platform/memFs'
import { defaultPrefs, encodeSave } from './files'
import { Repository } from './repository'
import {
  dirs,
  doc,
  enc,
  makePorts,
  onDisk,
  open,
  ownPath,
  seedGz,
  seedSave,
  testLogger
} from './testkit'

const tree = [node({ id: 'm1', parentId: null })]
const foreignPath = (id: string): string => `${dirs.saves}/save-${id}.json`
const text = async (fs: MemFs, p: string): Promise<string> =>
  new TextDecoder().decode(await fs.readFile(p))

describe('MRG-06 unreadable foreign files are skipped, never deleted', () => {
  it('skips bad json, bad checksum, newer schema and out-of-range data with warnings', async () => {
    const fs = new MemFs()
    await fs.mkdir(dirs.saves)
    seedSave(fs, doc('dev-a', { nodes: tree }))
    fs.seed(foreignPath('b'), enc('{ not json'))
    const badSum = JSON.parse(new TextDecoder().decode(encodeSave(doc('c')))) as {
      checksum: string
    }
    badSum.checksum = '0'.repeat(64)
    fs.seed(foreignPath('c'), enc(JSON.stringify(badSum)))
    fs.seed(
      foreignPath('d'),
      enc(JSON.stringify({ format: 'iwbam-save', schemaVersion: 7, checksum: 'x', data: {} }))
    )
    const outOfRange = doc('e', {
      sessions: [session({ id: 'neg', nodeId: 'm1', durationSec: -5 })]
    })
    fs.seed(foreignPath('e'), encodeSave(outOfRange))
    const good = doc('f', { sessions: [session({ id: 'ok', nodeId: 'm1' })], nodes: tree })
    seedSave(fs, good)
    const log = testLogger()
    const { loaded } = await Repository.open(
      dirs,
      { deviceName: 'T', deviceId: 'dev-a' },
      log,
      makePorts(fs, { t: 9 })
    )
    expect(loaded.skipped.map((s) => s.file).sort()).toEqual([
      'save-b.json',
      'save-c.json',
      'save-d.json',
      'save-e.json'
    ])
    expect(loaded.skipped.find((s) => s.file === 'save-d.json')?.reason).toBe('newer-schema')
    expect(log.lines.filter((l) => l.startsWith('warn: foreign save file skipped'))).toHaveLength(4)
    expect(loaded.doc.sessions.map((s) => s.id)).toEqual(['ok'])
    for (const n of ['b', 'c', 'd', 'e', 'f']) expect(fs.paths()).toContain(foreignPath(n))
    expect(await text(fs, foreignPath('b'))).toBe('{ not json')
  })

  it('a foreign file that cannot be read is skipped with a warning', async () => {
    const fs = new MemFs()
    await fs.mkdir(dirs.saves)
    fs.seed(`${dirs.userData}/device.json`, enc(JSON.stringify(defaultPrefs('dev-a', 'T'))))
    seedSave(fs, doc('dev-a', { nodes: tree }))
    seedSave(fs, doc('z', { nodes: tree }))
    const log = testLogger()
    const reads: string[] = []
    const real = fs.readFile.bind(fs)
    fs.readFile = (p: string) => {
      reads.push(p)
      return p === foreignPath('z')
        ? Promise.reject(Object.assign(new Error('EIO'), { code: 'EIO' }))
        : real(p)
    }
    const { loaded } = await Repository.open(
      dirs,
      { deviceName: 'T' },
      log,
      makePorts(fs, { t: 9 })
    )
    expect(loaded.skipped).toHaveLength(1)
    expect(fs.paths()).toContain(foreignPath('z'))
  })
})

describe('two-device fold', () => {
  it('device B, which holds a plan block, is folded into A and A rewrites its file', async () => {
    const fs = new MemFs()
    const a = doc('dev-a', { nodes: tree, sessions: [session({ id: 'sa', nodeId: 'm1' })] })
    const b = doc('dev-b', {
      nodes: tree,
      sessions: [session({ id: 'sb', nodeId: 'm1', updatedBy: 'dev-b' })],
      planBlocks: [planBlock({ id: 'pb', nodeId: 'm1', plannedMin: 25, updatedBy: 'dev-b' })]
    })
    seedSave(fs, a)
    seedSave(fs, b)
    const { loaded } = await open(fs, { t: 50 })
    expect(loaded.doc.sessions.map((s) => s.id).sort()).toEqual(['sa', 'sb'])
    expect(loaded.doc.planBlocks.map((p) => p.id)).toEqual(['pb'])
    expect(loaded.doc.deviceId).toBe('dev-a')
    const disk = JSON.parse(await text(fs, ownPath())) as {
      data: { planBlocks: unknown[]; sessions: unknown[] }
    }
    expect(disk.data.planBlocks).toHaveLength(1)
    expect(disk.data.sessions).toHaveLength(2)
    expect(await text(fs, foreignPath('dev-b'))).toBe(new TextDecoder().decode(encodeSave(b)))
    // a second open finds nothing to change
    const sig = (await fs.stat(ownPath())).mtimeMs
    await open(fs, { t: 60 })
    expect((await fs.stat(ownPath())).mtimeMs).toBe(sig)
  })

  it('a new device with only foreign files starts from them (source foreign)', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('old', { nodes: tree, sessions: [session({ id: 'x', nodeId: 'm1' })] }))
    const { loaded } = await open(fs, { t: 5 }, 'fresh')
    expect(loaded.source).toEqual({ kind: 'foreign' })
    expect(loaded.doc.deviceId).toBe('fresh')
    expect(loaded.doc.sessions).toHaveLength(1)
  })

  it('a guard failure on the fold opens read-only and writes nothing', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a', { nodes: tree }))
    seedSave(fs, doc('dev-b', { nodes: tree, sessions: [session({ id: 'sb', nodeId: 'm1' })] }))
    const before = await text(fs, ownPath())
    const { loaded } = await Repository.open(
      dirs,
      { deviceName: 'T', deviceId: 'dev-a' },
      testLogger(),
      {
        ...makePorts(fs, { t: 5 }),
        readOptions: { merge: (l: unknown) => l as never } as never
      }
    )
    expect(loaded.readonly).toBe(true)
    expect(await text(fs, ownPath())).toBe(before)
  })
})

describe('IO-01 export and import at file level', () => {
  const full = doc('dev-a', {
    nodes: tree,
    sessions: [session({ id: 's1', nodeId: 'm1', note: 'a, "b"\nc 中文' })],
    planBlocks: [planBlock({ id: 'p1', nodeId: 'm1' })]
  })

  it('JSON export then import into an empty app deep-equals; merge twice is a no-op', async () => {
    const fs1 = new MemFs()
    const a = await open(fs1)
    await a.repo.flushSync(full)
    expect((await a.repo.exportJson('/out/export.json')).ok).toBe(false) // directory does not exist
    await fs1.mkdir('/out')
    expect((await a.repo.exportJson('/out/export.json')).ok).toBe(true)
    const bytes = await fs1.readFile('/out/export.json')

    const fs2 = new MemFs()
    fs2.seed('/in/export.json', bytes)
    const b = await open(fs2, { t: 2_000_000 })
    const r1 = await b.repo.importJsonFile('/in/export.json', 'merge')
    expect(r1.ok).toBe(true)
    const content = (d: typeof full): unknown => ({ ...d, writeSeq: 0, savedAt: 0 })
    expect(content(b.repo.getDoc())).toEqual(content(full))
    const r2 = await b.repo.importJsonFile('/in/export.json', 'merge')
    expect(r2.ok && content(r2.value)).toEqual(content(full))
    expect((await onDisk(fs2)).sessions).toHaveLength(1)
  })

  it('replace-import needs confirmation, writes pre-destructive first, then replaces', async () => {
    const fs = new MemFs()
    fs.seed(
      '/in/x.json',
      encodeSave(doc('dev-x', { nodes: tree, sessions: [session({ id: 'new', nodeId: 'm1' })] }))
    )
    const { repo } = await open(fs, { t: 3_000_000 })
    repo.schedule(full)
    expect(await repo.importJsonFile('/in/x.json', 'replace')).toMatchObject({
      ok: false,
      code: 'CONFIRM_MISMATCH'
    })
    expect(await repo.listBackups()).toEqual([])
    const events: string[] = []
    const rename = fs.rename.bind(fs)
    fs.rename = (from, to) => {
      events.push(to)
      return rename(from, to)
    }
    const r = await repo.importJsonFile('/in/x.json', 'replace', { confirmed: true })
    expect(r.ok).toBe(true)
    const iBackup = events.findIndex((e) => e.includes('pre-destructive-'))
    const iSave = events.lastIndexOf(ownPath())
    expect(iBackup).toBeGreaterThanOrEqual(0)
    expect(iBackup).toBeLessThan(iSave)
    const live = (await repo.listBackups()).filter((b) => b.name.startsWith('pre-destructive-'))
    expect(live).toHaveLength(1)
    const ids = repo
      .getDoc()
      .sessions.filter((s) => s.deletedAt === null)
      .map((s) => s.id)
    expect(ids).toEqual(['new'])
  })

  it('a bad import file changes nothing', async () => {
    const fs = new MemFs()
    fs.seed('/in/bad.json', enc('nope'))
    const { repo } = await open(fs)
    expect(await repo.importJsonFile('/in/bad.json', 'merge')).toMatchObject({
      ok: false,
      code: 'IMPORT_INVALID'
    })
    expect(await repo.importJsonFile('/in/missing.json', 'merge')).toMatchObject({
      ok: false,
      code: 'IMPORT_INVALID'
    })
  })

  it('readImportFile strips the BOM and exportCsv writes both files', async () => {
    const fs = new MemFs()
    fs.seed('/in/s.csv', enc('﻿a,b'))
    const { repo } = await open(fs)
    expect(await repo.readImportFile('/in/s.csv')).toEqual({ ok: true, value: 'a,b' })
    expect(await repo.readImportFile('/in/none.csv')).toMatchObject({ ok: false })
    await repo.flushSync(full)
    await fs.mkdir('/csv')
    expect((await repo.exportCsv('/csv', () => 0)).ok).toBe(true)
    expect((await fs.readFile('/csv/sessions.csv')).slice(0, 3)).toEqual(
      new Uint8Array([0xef, 0xbb, 0xbf])
    )
    expect(await fs.readdir('/csv')).toEqual(['goals.csv', 'sessions.csv'])
    expect((await repo.exportCsv('/nodir', () => 0)).ok).toBe(false)
  })
})

describe('CON-06 restore writes pre-destructive first and skips the guard', () => {
  it('restores a backup after a confirmation, with the backup of the current file first', async () => {
    const fs = new MemFs()
    const old = doc('dev-a', { nodes: tree, sessions: [session({ id: 'old', nodeId: 'm1' })] })
    const current = doc('dev-a', { nodes: tree, sessions: [session({ id: 'cur', nodeId: 'm1' })] })
    seedSave(fs, current)
    seedGz(fs, `${dirs.backups}/auto-2026-01-01`, old)
    const { repo } = await open(fs, { t: 7_000_000 })
    expect(await repo.restoreBackup('../evil')).toMatchObject({ ok: false, code: 'INVALID_INPUT' })
    expect(await repo.restoreBackup('auto-2026-01-01')).toMatchObject({
      ok: false,
      code: 'CONFIRM_MISMATCH'
    })
    expect(await repo.restoreBackup('auto-2026-09-09', { confirmed: true })).toMatchObject({
      ok: false,
      code: 'IMPORT_INVALID'
    })
    const r = await repo.restoreBackup('auto-2026-01-01', { confirmed: true })
    expect(r.ok).toBe(true)
    const names = (await repo.listBackups()).map((b) => b.name)
    const pre = names.find((n) => n.startsWith('pre-destructive-'))
    expect(pre).toBeDefined()
    const live = repo
      .getDoc()
      .sessions.filter((s) => s.deletedAt === null)
      .map((s) => s.id)
    expect(live).toEqual(['old'])
    // the pre-destructive backup holds the state before the restore
    const again = await repo.restoreBackup(pre ?? '', { confirmed: true })
    expect(
      again.ok && again.value.sessions.filter((s) => s.deletedAt === null).map((s) => s.id)
    ).toEqual(['cur'])
  })
})

describe('device.json', () => {
  it('is created, patched durably, validated, and survives a reopen', async () => {
    const fs = new MemFs()
    const { repo, loaded } = await open(fs)
    expect(loaded.prefs.deviceId).toBe('dev-a')
    expect(await repo.updatePrefs({ theme: 'dark', volume: 0.2 })).toMatchObject({ ok: true })
    expect(await repo.updatePrefs({ volume: 7 })).toMatchObject({
      ok: false,
      code: 'INVALID_INPUT'
    })
    const hijack = await repo.updatePrefs({ deviceId: 'other' })
    expect(hijack.ok && hijack.value.deviceId).toBe('dev-a')
    fs.failNext('writeFile', 'EIO')
    expect(await repo.updatePrefs({ theme: 'light' })).toMatchObject({ ok: false, code: 'STORAGE' })
    expect(repo.getPrefs().theme).toBe('dark')
    const re = await open(fs, undefined, 'different')
    expect(re.loaded.prefs).toMatchObject({ deviceId: 'dev-a', theme: 'dark', volume: 0.2 })
  })

  it('an invalid device.json keeps the stored id; garbage makes a new one', async () => {
    const fs = new MemFs()
    await fs.mkdir(dirs.userData)
    fs.seed(
      `${dirs.userData}/device.json`,
      enc(JSON.stringify({ deviceId: 'keep-me', theme: 'neon' }))
    )
    expect((await open(fs)).loaded.prefs).toMatchObject({ deviceId: 'keep-me', theme: 'system' })
    fs.seed(`${dirs.userData}/device.json`, enc('{{'))
    const { loaded } = await Repository.open(dirs, { deviceName: 'T' }, testLogger(), {
      ...makePorts(fs, { t: 1 }),
      newId: () => 'gen-1'
    })
    expect(loaded.prefs.deviceId).toBe('gen-1')
  })
})

describe('migration backup', () => {
  it('writes pre-migrate-v1 before using a migrated file', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a', { nodes: tree }))
    const { loaded, repo } = await Repository.open(
      dirs,
      { deviceName: 'T', deviceId: 'dev-a' },
      testLogger(),
      {
        ...makePorts(fs, { t: 1 }),
        readOptions: {
          latest: 2,
          migrations: { 1: (r) => r },
          parse: (f) => parseSaveFile({ ...(f as object), schemaVersion: 1 })
        }
      }
    )
    expect(loaded.migratedFrom).toBe(1)
    expect((await repo.listBackups()).map((b) => b.name)).toContain('pre-migrate-v1')
  })

  it('a failing migration backup opens read-only', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a', { nodes: tree }))
    fs.seed(`${dirs.userData}/device.json`, enc(JSON.stringify(defaultPrefs('dev-a', 'T'))))
    fs.failNext('writeFile', 'ENOSPC', 5)
    const { loaded } = await Repository.open(dirs, { deviceName: 'T' }, testLogger(), {
      ...makePorts(fs, { t: 1 }),
      readOptions: {
        latest: 2,
        migrations: { 1: (r) => r },
        parse: (f) => parseSaveFile({ ...(f as object), schemaVersion: 1 })
      }
    })
    expect(loaded.readonly).toBe(true)
  })
})

describe('crash-point enumeration', () => {
  const oldDoc = doc('dev-a', {
    nodes: tree,
    sessions: [session({ id: 'old', nodeId: 'm1', durationSec: 100 })]
  })
  const newDoc = doc('dev-a', {
    nodes: tree,
    sessions: [session({ id: 'old', nodeId: 'm1', durationSec: 160 })]
  })
  const sec = (d: { sessions: Array<{ durationSec: number }> }): number | undefined =>
    d.sessions[0]?.durationSec

  it('flush: after any crash the old or the new file is intact; an acknowledged flush is never lost', async () => {
    for (const platform of ['posix', 'win'] as const) {
      let acknowledged = false
      for (let n = 0; n < 40 && !acknowledged; n++) {
        const fs = new MemFs({ platform })
        seedSave(fs, oldDoc)
        const { repo } = await open(fs, { t: 8_000_000 })
        fs.crashAfter(n)
        let acked = false
        try {
          const r = await repo.flushSync(newDoc)
          acked = r.ok
        } catch (e) {
          expect(e).toBeInstanceOf(CrashError)
        }
        if (!acked && fs.durableBytes(ownPath()) === undefined) throw new Error('lost')
        fs.crash()
        fs.reboot()
        const re = await open(fs, { t: 8_000_001 })
        expect([100, 160]).toContain(sec(re.loaded.doc))
        if (acked) {
          expect(sec(re.loaded.doc)).toBe(160)
          acknowledged = true
        }
      }
      expect(acknowledged).toBe(true)
    }
  })

  it('open: a crash anywhere while recovering or folding leaves a loadable state', async () => {
    let finished = false
    for (let n = 0; n < 60 && !finished; n++) {
      const fs = new MemFs()
      seedSave(fs, doc('dev-b', { nodes: tree, sessions: [session({ id: 'b', nodeId: 'm1' })] }))
      fs.seed(ownPath(), enc('torn'))
      seedGz(fs, `${dirs.backups}/save.prev`, oldDoc)
      fs.seed(`${ownPath()}.tmp-1-1`, enc('x'))
      fs.crashAfter(n)
      try {
        await open(fs, { t: 9_000_000 })
        finished = true
      } catch (e) {
        expect(String(e)).toMatch(/crash/)
      }
      fs.crash()
      fs.reboot()
      const re = await open(fs, { t: 9_000_001 })
      expect(re.loaded.doc.sessions.map((s) => s.id).sort()).toEqual(['b', 'old'])
    }
    expect(finished).toBe(true)
  })
})

describe('a real directory with a non-ASCII name with spaces', () => {
  it('opens, saves, backs up and reopens through NodeFs', async () => {
    const root = await mkdtemp(join(tmpdir(), 'iwbam 数据 测试 '))
    try {
      const d = resolveDirs({
        platform: process.platform,
        appData: root,
        env: { IWBAM_USER_DATA: join(root, 'ユーザー data') }
      })
      const clock = { t: Date.UTC(2026, 5, 1) }
      const ports = { fs: new NodeFs(), now: () => clock.t, sleep: () => Promise.resolve() }
      const { repo } = await Repository.open(
        d,
        { deviceName: 'N', deviceId: 'dev-n' },
        testLogger(),
        ports
      )
      await repo.flushSync(doc('dev-n', { nodes: tree }))
      clock.t += 1000
      await repo.flushSync(
        doc('dev-n', { nodes: tree, sessions: [session({ id: 'r', nodeId: 'm1' })] })
      )
      expect((await repo.preDestructiveBackup()).ok).toBe(true)
      const again = await Repository.open(d, { deviceName: 'N' }, testLogger(), ports)
      expect(again.loaded.doc.sessions.map((s) => s.id)).toEqual(['r'])
      expect(await readdir(d.saves)).toEqual(['save-dev-n.json'])
      const names = (await readdir(d.backups)).sort()
      expect(names).toHaveLength(3)
      expect(names[0]).toBe('auto-2026-06-01')
      expect(names[1]).toMatch(/^pre-destructive-/)
      expect(names[2]).toBe('save.prev')
      expect((await readFile(join(d.userData, 'device.json'), 'utf8')).includes('dev-n')).toBe(true)
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})
