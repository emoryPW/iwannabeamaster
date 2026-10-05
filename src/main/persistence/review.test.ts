import { describe, expect, it } from 'vitest'
import { MemFs } from '../platform/memFs'
import { PRE_MIGRATE_RE, prune } from './backups'
import { node, session } from '@shared/testing'
import { defaultPrefs } from './files'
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

describe('review fixes', () => {
  it('prunes pre-migrate backups by numeric version', async () => {
    const fs = new MemFs()
    await fs.mkdir(dirs.backups)
    for (const v of [9, 10, 11, 12]) fs.seed(`${dirs.backups}/pre-migrate-v${v}`, enc('x'))
    await prune(fs, dirs, PRE_MIGRATE_RE, 3)
    expect((await fs.readdir(dirs.backups)).sort()).toEqual([
      'pre-migrate-v10',
      'pre-migrate-v11',
      'pre-migrate-v12'
    ])
  })

  it('a locked own file is not quarantined: opens read-only, file stays', async () => {
    const fs = new MemFs()
    await fs.mkdir(dirs.saves)
    seedSave(fs, doc('dev-a'))
    fs.failNext('readFile', 'EBUSY', 7)
    const { repo, loaded } = await open(fs)
    expect(repo.isReadonly).toBe(true)
    expect(loaded.quarantined).toEqual([])
    expect(await fs.readdir(dirs.saves)).toContain('save-dev-a.json')
    expect(ownPath()).toContain('save-dev-a.json')
  })

  it('a failed initial write does not stop open', async () => {
    const fs = new MemFs()
    await fs.mkdir(dirs.saves)
    seedSave(fs, doc('dev-b'), `${dirs.saves}/save-dev-b.json`)
    fs.failNext('rename', 'ENOSPC', 20)
    const { repo, loaded } = await open(fs)
    expect(loaded.notices.some((n) => n.kind === 'storage')).toBe(true)
    await repo.close()
  })

  it('restore recovers from a read-only fold-guard stop', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a', { nodes: tree }))
    seedSave(fs, doc('dev-b', { nodes: tree, sessions: [session({ id: 'sb', nodeId: 'm1' })] }))
    seedGz(
      fs,
      `${dirs.backups}/auto-2026-01-01`,
      doc('dev-a', { nodes: tree, sessions: [session({ id: 'old', nodeId: 'm1' })] })
    )
    const { repo } = await Repository.open(
      dirs,
      { deviceName: 'T', deviceId: 'dev-a' },
      testLogger(),
      {
        ...makePorts(fs, { t: 5 }),
        readOptions: { merge: (l: unknown) => l as never } as never
      }
    )
    expect(repo.isReadonly).toBe(true)
    let cleared = 0
    repo.handlers.onReadonlyCleared = () => void cleared++
    const r = await repo.restoreBackup('auto-2026-01-01', { confirmed: true })
    expect(r.ok).toBe(true)
    expect(repo.isReadonly).toBe(false)
    expect(cleared).toBe(1)
    expect((await onDisk(fs)).sessions.map((x) => x.id)).toEqual(['old'])
  })

  it('a newer-schema file stays blocked for restore', async () => {
    const fs = new MemFs()
    fs.seed(
      ownPath(),
      enc(JSON.stringify({ format: 'iwbam-save', schemaVersion: 9, checksum: 'x', data: {} }))
    )
    seedGz(fs, `${dirs.backups}/auto-2026-01-01`, doc('dev-a'))
    const { repo } = await open(fs)
    expect(await repo.restoreBackup('auto-2026-01-01', { confirmed: true })).toMatchObject({
      ok: false,
      code: 'READONLY'
    })
  })

  it('a locked stale temp file does not stop open', async () => {
    const fs = new MemFs()
    await fs.mkdir(dirs.saves)
    fs.seed(`${ownPath()}.tmp-1-0`, enc('x'))
    fs.failNext('unlink', 'EBUSY', 3)
    const { loaded } = await open(fs)
    expect(loaded.readonly).toBe(false)
  })

  it('a quarantine with no backup but a foreign file says where the data came from', async () => {
    const fs = new MemFs()
    await fs.mkdir(dirs.saves)
    fs.seed(ownPath(), enc('garbage'))
    seedSave(fs, doc('dev-b', { nodes: tree, sessions: [session({ id: 'sb', nodeId: 'm1' })] }))
    const { loaded } = await open(fs)
    expect(loaded.source).toEqual({ kind: 'foreign' })
    expect(loaded.quarantined).toHaveLength(1)
    expect(loaded.notices.map((n) => [n.kind, n.params['source']])).toEqual([
      ['recovered', 'foreign']
    ])
  })

  it('a quarantine that leaves an empty app says so', async () => {
    const fs = new MemFs()
    await fs.mkdir(dirs.saves)
    fs.seed(ownPath(), enc('garbage'))
    const { loaded } = await open(fs)
    expect(loaded.notices.map((n) => n.kind)).toEqual(['recovered'])
  })

  it('a failing migration keeps the own file and opens read-only', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a', { nodes: tree }))
    fs.seed(`${dirs.userData}/device.json`, enc(JSON.stringify(defaultPrefs('dev-a', 'T'))))
    const { loaded, repo } = await Repository.open(dirs, { deviceName: 'T' }, testLogger(), {
      ...makePorts(fs, { t: 1 }),
      readOptions: {
        latest: 2,
        migrations: {
          1: () => {
            throw new Error('boom')
          }
        }
      }
    })
    expect(loaded.readonly).toBe(true)
    expect(loaded.quarantined).toEqual([])
    expect(repo.isReadonly).toBe(true)
    expect(await fs.readdir(dirs.saves)).toContain('save-dev-a.json')
    expect(loaded.notices.map((n) => n.params['reason'])).toEqual(['migration'])
  })

  it('an unreadable device.json with several save files opens read-only and mints no id', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a'))
    seedSave(fs, doc('dev-b'))
    fs.seed(`${dirs.userData}/device.json`, enc(JSON.stringify(defaultPrefs('dev-a', 'T'))))
    fs.failNext('readFile', 'EBUSY', 3)
    const { loaded, repo } = await Repository.open(dirs, { deviceName: 'T' }, testLogger(), {
      ...makePorts(fs, { t: 1 }),
      newId: () => 'phantom'
    })
    expect(loaded.readonly).toBe(true)
    expect(await fs.readdir(dirs.saves)).not.toContain('save-phantom.json')
    expect(await repo.updatePrefs({ theme: 'dark' })).toMatchObject({ ok: false, code: 'STORAGE' })
  })

  it('open survives a directory that cannot be created', async () => {
    const fs = new MemFs()
    fs.failNext('mkdir', 'EACCES')
    const { repo } = await open(fs)
    expect(repo).toBeDefined()
    await repo.close()
  })

  it('restore after a runtime migration stop replaces the external file', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a', { nodes: tree }))
    seedGz(
      fs,
      `${dirs.backups}/auto-2026-01-01`,
      doc('dev-a', { nodes: tree, sessions: [session({ id: 'old', nodeId: 'm1' })] })
    )
    const readOptions: Record<string, unknown> = { latest: 1 }
    const { repo } = await Repository.open(
      dirs,
      { deviceName: 'T', deviceId: 'dev-a' },
      testLogger(),
      { ...makePorts(fs, { t: 5 }), readOptions }
    )
    expect(repo.isReadonly).toBe(false)
    readOptions['latest'] = 2
    readOptions['migrations'] = {
      1: (d: unknown) => {
        if (JSON.stringify(d).includes('POISON')) throw new Error('boom')
        return d
      }
    }
    seedSave(fs, doc('dev-a', { nodes: tree, sessions: [session({ id: 'POISON', nodeId: 'm1' })] }))
    expect((await repo.flushSync(repo.getDoc())).ok).toBe(false)
    expect(repo.isReadonly).toBe(true)
    readOptions['latest'] = 1 // the backup parses again; the external file would merge if it were probed
    const r = await repo.restoreBackup('auto-2026-01-01', { confirmed: true })
    expect(r).toMatchObject({ ok: true })
    expect(repo.isReadonly).toBe(false)
    expect((await onDisk(fs)).sessions.map((x) => x.id)).toEqual(['old'])
  })

  const devPath = `${dirs.userData}/device.json`
  const openNoId = (fs: MemFs, t = 1): ReturnType<typeof Repository.open> =>
    Repository.open(dirs, { deviceName: 'T' }, testLogger(), {
      ...makePorts(fs, { t }),
      newId: () => 'phantom'
    })

  it('a corrupt device.json with one save file stores the borrowed id, so a later second file is no phantom', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a'))
    fs.seed(devPath, enc('{{'))
    const first = await openNoId(fs)
    expect(first.loaded.readonly).toBe(false)
    await first.repo.close()
    const stored = JSON.parse(new TextDecoder().decode(await fs.readFile(devPath))) as {
      deviceId?: string
    }
    expect(stored.deviceId).toBe('dev-a')
    seedSave(fs, doc('dev-b'))
    const second = await openNoId(fs, 2)
    expect(second.loaded.doc.deviceId).toBe('dev-a')
    expect(await fs.readdir(dirs.saves)).not.toContain('save-phantom.json')
    await second.repo.close()
  })

  it('a corrupt device.json with several save files opens read-only and keeps the file', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a'))
    seedSave(fs, doc('dev-b'))
    fs.seed(devPath, enc('{{'))
    const { loaded } = await openNoId(fs)
    expect(loaded.readonly).toBe(true)
    expect(await fs.readdir(dirs.saves)).not.toContain('save-phantom.json')
    expect(new TextDecoder().decode(await fs.readFile(devPath))).toBe('{{')
  })

  it('a corrupt device.json with an unlistable saves directory stays unresolved', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a'))
    seedSave(fs, doc('dev-b'))
    fs.seed(devPath, enc('{{'))
    const readdir = fs.readdir.bind(fs)
    let calls = 0
    // The first three listings are the stale-temp sweeps; the fourth is the device-id recovery.
    fs.readdir = async (d: string) => {
      if (++calls === 4) {
        const e = new Error('EACCES') as Error & { code: string }
        e.code = 'EACCES'
        throw e
      }
      return readdir(d)
    }
    const { loaded } = await openNoId(fs)
    expect(loaded.readonly).toBe(true)
    expect(await fs.readdir(dirs.saves)).not.toContain('save-phantom.json')
    expect(new TextDecoder().decode(await fs.readFile(devPath))).toBe('{{')
  })

  it('open survives a stat failure on the own save file', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a'))
    fs.failNext('stat', 'EACCES', 20)
    const { repo } = await open(fs)
    expect(repo).toBeDefined()
  })

  it('a failed restore from read-only keeps the document the user sees', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a', { nodes: tree }))
    seedSave(fs, doc('dev-b', { nodes: tree, sessions: [session({ id: 'sb', nodeId: 'm1' })] }))
    seedGz(
      fs,
      `${dirs.backups}/auto-2026-01-01`,
      doc('dev-a', { nodes: tree, sessions: [session({ id: 'old', nodeId: 'm1' })] })
    )
    const { repo } = await Repository.open(
      dirs,
      { deviceName: 'T', deviceId: 'dev-a' },
      testLogger(),
      {
        ...makePorts(fs, { t: 5 }),
        readOptions: { merge: (l: unknown) => l as never } as never
      }
    )
    expect(repo.isReadonly).toBe(true)
    const before = repo.getDoc()
    fs.failNext('rename', 'ENOSPC', 50)
    const r = await repo.restoreBackup('auto-2026-01-01', { confirmed: true })
    expect(r.ok).toBe(false)
    expect(repo.isReadonly).toBe(true)
    expect(repo.getDoc()).toEqual(before)
  })

  it('a restore whose write fails (after the backup) keeps the visible document and the stop', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a', { nodes: tree }))
    seedSave(fs, doc('dev-b', { nodes: tree, sessions: [session({ id: 'sb', nodeId: 'm1' })] }))
    seedGz(
      fs,
      `${dirs.backups}/auto-2026-01-01`,
      doc('dev-a', { nodes: tree, sessions: [session({ id: 'old', nodeId: 'm1' })] })
    )
    const { repo } = await Repository.open(
      dirs,
      { deviceName: 'T', deviceId: 'dev-a' },
      testLogger(),
      {
        ...makePorts(fs, { t: 5 }),
        readOptions: { merge: (l: unknown) => l as never } as never
      }
    )
    expect(repo.isReadonly).toBe(true)
    const before = repo.getDoc()
    const rename = fs.rename.bind(fs)
    fs.rename = async (from: string, to: string) => {
      if (to.startsWith(dirs.saves)) {
        const e = new Error('ENOSPC') as Error & { code: string }
        e.code = 'ENOSPC'
        throw e
      }
      return rename(from, to)
    }
    const r = await repo.restoreBackup('auto-2026-01-01', { confirmed: true })
    expect(r.ok).toBe(false)
    expect(repo.isReadonly).toBe(true)
    expect(repo.getDoc()).toEqual(before)
  })

  it('a restore from read-only returns STORAGE when the own file cannot be stat-ed', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a', { nodes: tree }))
    seedSave(fs, doc('dev-b', { nodes: tree, sessions: [session({ id: 'sb', nodeId: 'm1' })] }))
    seedGz(fs, `${dirs.backups}/auto-2026-01-01`, doc('dev-a', { nodes: tree }))
    const { repo } = await Repository.open(
      dirs,
      { deviceName: 'T', deviceId: 'dev-a' },
      testLogger(),
      {
        ...makePorts(fs, { t: 5 }),
        readOptions: { merge: (l: unknown) => l as never } as never
      }
    )
    expect(repo.isReadonly).toBe(true)
    const stat = fs.stat.bind(fs)
    fs.stat = async (p: string) => {
      if (p === `${dirs.saves}/save-dev-a.json` && backupDone(fs)) {
        const e = new Error('EACCES') as Error & { code: string }
        e.code = 'EACCES'
        throw e
      }
      return stat(p)
    }
    const r = await repo.restoreBackup('auto-2026-01-01', { confirmed: true })
    expect(r.ok).toBe(false)
    expect(repo.isReadonly).toBe(true)
  })

  it('a restore whose directory fsync fails after the rename reports the restored document', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a', { nodes: tree }))
    seedSave(fs, doc('dev-b', { nodes: tree, sessions: [session({ id: 'sb', nodeId: 'm1' })] }))
    seedGz(
      fs,
      `${dirs.backups}/auto-2026-01-01`,
      doc('dev-a', { nodes: tree, sessions: [session({ id: 'old', nodeId: 'm1' })] })
    )
    const { repo } = await Repository.open(
      dirs,
      { deviceName: 'T', deviceId: 'dev-a' },
      testLogger(),
      {
        ...makePorts(fs, { t: 5 }),
        readOptions: { merge: (l: unknown) => l as never } as never
      }
    )
    expect(repo.isReadonly).toBe(true)
    const fsync = fs.fsyncDir.bind(fs)
    fs.fsyncDir = async (p: string) => {
      if (backupDone(fs) && p.startsWith(dirs.saves)) {
        const e = new Error('EIO') as Error & { code: string }
        e.code = 'EIO'
        throw e
      }
      return fsync(p)
    }
    await repo.restoreBackup('auto-2026-01-01', { confirmed: true })
    expect(repo.getDoc().sessions.map((x) => x.id)).toEqual(
      (await onDisk(fs)).sessions.map((x) => x.id)
    )
    expect(repo.getDoc().sessions.map((x) => x.id)).toEqual(['old'])
    expect(repo.isReadonly).toBe(false)
  })

  async function readonlyRepo(fs: MemFs): Promise<Repository> {
    seedSave(fs, doc('dev-a', { nodes: tree }))
    seedSave(fs, doc('dev-b', { nodes: tree, sessions: [session({ id: 'sb', nodeId: 'm1' })] }))
    seedGz(
      fs,
      `${dirs.backups}/auto-2026-01-01`,
      doc('dev-a', { nodes: tree, sessions: [session({ id: 'old', nodeId: 'm1' })] })
    )
    const { repo } = await Repository.open(
      dirs,
      { deviceName: 'T', deviceId: 'dev-a' },
      testLogger(),
      {
        ...makePorts(fs, { t: 5 }),
        readOptions: { merge: (l: unknown) => l as never } as never
      }
    )
    expect(repo.isReadonly).toBe(true)
    return repo
  }

  function eio(code: string): Error {
    const e = new Error(code) as Error & { code: string }
    e.code = code
    return e
  }

  it('a restore is not reported ok when an external change, not the restore, replaced the file', async () => {
    const fs = new MemFs()
    const repo = await readonlyRepo(fs)
    const before = repo.getDoc()
    const own = ownPath()
    let stats = 0
    const stat = fs.stat.bind(fs)
    fs.stat = async (p: string) => {
      // The second stat of the own file after the backup is the one in writeNow: swap in a bad file there.
      if (p === own && backupDone(fs) && ++stats === 2) fs.seed(own, enc('{not json'))
      return stat(p)
    }
    const rename = fs.rename.bind(fs)
    fs.rename = async (from: string, to: string) => {
      if (to === own) throw eio('ENOSPC')
      return rename(from, to)
    }
    const r = await repo.restoreBackup('auto-2026-01-01', { confirmed: true })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.code).toBe('STORAGE')
    expect(repo.isReadonly).toBe(true)
    expect(repo.getDoc()).toEqual(before)
  })

  it('a restore whose write never started is not mistaken for the untouched file on disk', async () => {
    const fs = new MemFs()
    const repo = await readonlyRepo(fs)
    const before = repo.getDoc()
    const own = ownPath()
    let stats = 0
    const stat = fs.stat.bind(fs)
    fs.stat = async (p: string) => {
      // The second stat of the own file after the backup is writeNow's first; it fails once, before any write.
      if (p === own && backupDone(fs) && ++stats === 2) throw eio('EBUSY')
      return stat(p)
    }
    const r = await repo.restoreBackup('auto-2026-01-01', { confirmed: true })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.code).toBe('STORAGE')
    expect(repo.isReadonly).toBe(true)
    expect(repo.getDoc()).toEqual(before)
    expect((await onDisk(fs)).sessions.map((x) => x.id)).not.toContain('old')
  })

  it('a restore whose fsync and follow-up stat both fail after the rename counts as restored', async () => {
    const fs = new MemFs()
    const repo = await readonlyRepo(fs)
    const own = ownPath()
    let renamed = false
    const rename = fs.rename.bind(fs)
    fs.rename = async (from: string, to: string) => {
      await rename(from, to)
      if (to === own) renamed = true
    }
    const fsync = fs.fsyncDir.bind(fs)
    fs.fsyncDir = async (p: string) => {
      if (renamed && p.startsWith(dirs.saves)) throw eio('EIO')
      return fsync(p)
    }
    const stat = fs.stat.bind(fs)
    fs.stat = async (p: string) => {
      if (renamed && p === own) throw eio('EACCES')
      return stat(p)
    }
    await repo.restoreBackup('auto-2026-01-01', { confirmed: true })
    expect(repo.isReadonly).toBe(false)
    expect(repo.getDoc().sessions.map((x) => x.id)).toEqual(['old'])
  })

  it('after a restore with a failed fsync, the next save does not re-merge the restored file', async () => {
    const fs = new MemFs()
    const repo = await readonlyRepo(fs)
    const merged: string[] = []
    const errors: string[] = []
    repo.handlers = {
      onMerged: (d) => merged.push(...d.sessions.map((s) => s.id)),
      onStorageError: (e) => errors.push(e.code)
    }
    let failFsync = true
    const fsync = fs.fsyncDir.bind(fs)
    fs.fsyncDir = async (p: string) => {
      if (failFsync && backupDone(fs) && p.startsWith(dirs.saves)) throw eio('EIO')
      return fsync(p)
    }
    const r = await repo.restoreBackup('auto-2026-01-01', { confirmed: true })
    expect(r.ok).toBe(true)
    // The restore landed; the failed directory sync must not leave a storage notice behind.
    expect(errors).toEqual([])
    failFsync = false
    const next = repo.getDoc()
    repo.schedule(next)
    expect((await repo.flushSync()).ok).toBe(true)
    expect(merged).toEqual([])
  })

  it('a failed stat right after a successful rename does not fail the write', async () => {
    const fs = new MemFs()
    seedSave(fs, doc('dev-a', { nodes: tree }))
    const { repo } = await open(fs)
    const errors: string[] = []
    repo.handlers = { onStorageError: (e) => errors.push(e.code) }
    const own = ownPath()
    let renamed = false
    const rename = fs.rename.bind(fs)
    fs.rename = async (from: string, to: string) => {
      await rename(from, to)
      if (to === own) renamed = true
    }
    const stat = fs.stat.bind(fs)
    fs.stat = async (p: string) => {
      if (renamed && p === own) {
        renamed = false
        throw eio('EACCES')
      }
      return stat(p)
    }
    const d1 = { ...repo.getDoc(), sessions: [session({ id: 's1', nodeId: 'm1' })] }
    expect((await repo.flushSync(d1)).ok).toBe(true)
    expect(errors).toEqual([])
    const d2 = { ...d1, sessions: [...d1.sessions, session({ id: 's2', nodeId: 'm1' })] }
    expect((await repo.flushSync(d2)).ok).toBe(true)
    expect((await onDisk(fs)).sessions.map((x) => x.id)).toEqual(['s1', 's2'])
  })
})

function backupDone(fs: MemFs): boolean {
  return fs.paths().some((p) => p.includes('pre-destructive-'))
}
