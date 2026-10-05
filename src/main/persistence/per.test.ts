import { describe, expect, it, vi } from 'vitest'
import { MemFs } from '../platform/memFs'
import { dirs, doc, enc, onDisk, open, ownPath, seedGz, seedSave } from './testkit'
import { defaultPrefs, encodeSave } from './files'
import { node, session } from '@shared/testing'

const tree = [node({ id: 'm1', parentId: null })]
const withSession = (n: number) =>
  doc('dev-a', { nodes: tree, sessions: [session({ id: 's1', nodeId: 'm1', durationSec: n })] })

describe('PER-01 stale temp cleanup at boot', () => {
  it('removes leftover temp files and keeps the intact old file', async () => {
    const fs = new MemFs()
    await fs.mkdir(dirs.saves)
    await fs.mkdir(dirs.backups)
    seedSave(fs, withSession(60))
    fs.seed(`${ownPath()}.tmp-99-1`, enc('{"half'))
    fs.seed(`${dirs.backups}/save.prev.tmp-99-2`, enc('x'))
    const { loaded } = await open(fs)
    expect(fs.paths().filter((p) => p.includes('.tmp-'))).toEqual([])
    expect(loaded.source).toEqual({ kind: 'own' })
    expect(loaded.doc.sessions[0]?.durationSec).toBe(60)
  })
})

describe('PER-02 corrupt files fall back and are quarantined', () => {
  it('truncated file: save.prev wins, the bad file moves to corrupt/', async () => {
    const fs = new MemFs()
    seedGz(fs, `${dirs.backups}/save.prev`, withSession(30))
    fs.seed(ownPath(), encodeSave(withSession(90)).slice(0, 40))
    const { loaded, repo } = await open(fs)
    expect(loaded.source).toEqual({ kind: 'save.prev' })
    expect(loaded.doc.sessions[0]?.durationSec).toBe(30)
    expect(loaded.quarantined).toHaveLength(1)
    expect(await fs.readdir(dirs.corrupt)).toHaveLength(1)
    expect(loaded.notices.map((n) => n.kind)).toEqual(['recovered'])
    expect(repo.getDoc().sessions).toHaveLength(1)
    // the recovered document was written back
    expect((await onDisk(fs)).sessions).toHaveLength(1)
  })

  it('wrong checksum: falls to the newest auto backup', async () => {
    const fs = new MemFs()
    const bad = JSON.parse(new TextDecoder().decode(encodeSave(withSession(90)))) as {
      checksum: string
    }
    bad.checksum = 'f'.repeat(64)
    fs.seed(ownPath(), enc(JSON.stringify(bad)))
    seedGz(fs, `${dirs.backups}/auto-2026-01-01`, withSession(10))
    seedGz(fs, `${dirs.backups}/auto-2026-01-02`, withSession(20))
    const { loaded } = await open(fs)
    expect(loaded.source).toEqual({ kind: 'auto', name: 'auto-2026-01-02' })
    expect(loaded.doc.sessions[0]?.durationSec).toBe(20)
  })

  it('every source corrupt: starts empty and does not write over anything', async () => {
    const fs = new MemFs()
    await fs.mkdir(dirs.saves)
    fs.seed(ownPath(), enc('garbage'))
    fs.seed(`${dirs.backups}/save.prev`, enc('garbage'))
    const { loaded, repo } = await open(fs)
    expect(loaded.source).toEqual({ kind: 'empty' })
    expect(loaded.doc.sessions).toEqual([])
    expect(await fs.readdir(dirs.corrupt)).toHaveLength(1)
    expect(fs.paths()).not.toContain(ownPath())
    expect(repo.isReadonly).toBe(false)
  })

  it('an own file that cannot be moved opens read-only', async () => {
    const fs = new MemFs()
    await fs.mkdir(dirs.saves)
    fs.seed(ownPath(), enc('garbage'))
    fs.seed(`${dirs.userData}/device.json`, enc(JSON.stringify(defaultPrefs('dev-a', 'Test'))))
    fs.failNext('rename', 'EPERM')
    const { loaded, repo } = await open(fs)
    expect(loaded.readonly).toBe(true)
    expect(repo.isReadonly).toBe(true)
    expect(await fs.readFile(ownPath())).toEqual(enc('garbage'))
    expect((await repo.flushSync(doc())).ok).toBe(false)
  })

  it('a newer schema opens read-only and is never touched', async () => {
    const fs = new MemFs()
    const raw = enc(
      JSON.stringify({ format: 'iwbam-save', schemaVersion: 9, checksum: 'x', data: {} })
    )
    fs.seed(ownPath(), raw)
    const { loaded, repo } = await open(fs)
    expect(loaded.readonly).toBe(true)
    repo.schedule(doc())
    expect(await repo.close()).toEqual({ ok: true, value: null })
    expect(await fs.readFile(ownPath())).toEqual(raw)
  })
})

describe('PER-05 backups and pruning', () => {
  it('20 days of saves leave 14 auto backups; save.prev is rate limited', async () => {
    const fs = new MemFs()
    const clock = { t: Date.UTC(2026, 0, 1, 12) }
    const { repo } = await open(fs, clock)
    for (let day = 0; day < 20; day++) {
      clock.t = Date.UTC(2026, 0, 1 + day, 12)
      await repo.flushSync(withSession(60 + day))
      clock.t += 1000
      await repo.flushSync(withSession(70 + day))
    }
    const names = (await repo.listBackups()).map((b) => b.name)
    const autos = names.filter((n) => n.startsWith('auto-'))
    expect(autos).toHaveLength(14)
    expect(autos[0]).toBe('auto-2026-01-20')
    expect(names).toContain('save.prev')
  })

  it('pre-destructive backups are kept 5 deep and hold the flushed state', async () => {
    const fs = new MemFs()
    const clock = { t: 5_000_000 }
    const { repo } = await open(fs, clock)
    repo.schedule(withSession(77))
    const names: string[] = []
    for (let i = 0; i < 7; i++) {
      clock.t += 1
      const r = await repo.preDestructiveBackup()
      expect(r.ok).toBe(true)
      if (r.ok && r.value !== null) names.push(r.value)
    }
    const kept = (await repo.listBackups()).filter((b) => b.name.startsWith('pre-destructive-'))
    expect(kept.map((b) => b.name).sort()).toEqual(names.slice(2).sort())
    // a second one in the same millisecond gets its own name
    const a = await repo.preDestructiveBackup()
    const b = await repo.preDestructiveBackup()
    expect(a.ok && b.ok && a.value !== b.value).toBe(true)
  })

  it('without a file there is nothing to back up', async () => {
    const { repo } = await open(new MemFs())
    expect(await repo.preDestructiveBackup()).toEqual({ ok: true, value: null })
  })
})

describe('PER-06 debounce and rename retries', () => {
  it('50 mutations inside 300 ms make one write; flushSync writes at once', async () => {
    vi.useFakeTimers()
    try {
      const fs = new MemFs()
      const { repo } = await open(fs, { t: 0 })
      const spy = vi.spyOn(fs, 'rename')
      const ownRenames = (): number => spy.mock.calls.filter((c) => c[1] === ownPath()).length
      for (let i = 0; i < 50; i++) {
        repo.schedule(withSession(60 + i))
        await vi.advanceTimersByTimeAsync(5)
      }
      expect(ownRenames()).toBe(0)
      await vi.advanceTimersByTimeAsync(400)
      expect(ownRenames()).toBe(1)
      repo.schedule(withSession(999))
      expect((await repo.close()).ok).toBe(true)
      expect(ownRenames()).toBe(2)
      const saved = await onDisk(fs)
      expect(saved.sessions[0]?.durationSec).toBe(999)
    } finally {
      vi.useRealTimers()
    }
  })

  it('the max wait of 2 s bounds a stream of mutations', async () => {
    vi.useFakeTimers()
    try {
      const fs = new MemFs()
      const clock = { t: 0 }
      const { repo } = await open(fs, clock)
      const spy = vi.spyOn(fs, 'rename')
      const ownRenames = (): number => spy.mock.calls.filter((c) => c[1] === ownPath()).length
      for (let i = 0; i < 30; i++) {
        repo.schedule(withSession(i + 1))
        clock.t += 100
        await vi.advanceTimersByTimeAsync(100)
      }
      expect(ownRenames()).toBeGreaterThanOrEqual(1)
      await repo.close()
    } finally {
      vi.useRealTimers()
    }
  })

  it('EPERM on rename retries three times, then surfaces STORAGE', async () => {
    const fs = new MemFs()
    const { repo } = await open(fs)
    await repo.flushSync(withSession(0))
    await repo.flushSync(withSession(0)) // prev and auto backups are done
    fs.failNext('rename', 'EPERM', 3)
    expect((await repo.flushSync(withSession(1))).ok).toBe(true)
    fs.failNext('rename', 'EPERM', 4)
    const r = await repo.flushSync(withSession(2))
    expect(r).toMatchObject({ ok: false, code: 'STORAGE' })
    const saved = await onDisk(fs)
    expect(saved.sessions[0]?.durationSec).toBe(1)
    expect(fs.paths().filter((p) => p.includes('.tmp-'))).toEqual([])
    // the failed document is still pending and goes out on the next flush
    expect((await repo.flushSync()).ok).toBe(true)
    const again = await onDisk(fs)
    expect(again.sessions[0]?.durationSec).toBe(2)
  })

  it('a failing background write reports, retries every 5 s and recovers', async () => {
    vi.useFakeTimers()
    try {
      const fs = new MemFs()
      const { repo } = await open(fs, { t: 0 })
      const events: string[] = []
      repo.handlers = {
        onStorageError: (e) => events.push(`err:${e.code}`),
        onStorageOk: () => events.push('ok')
      }
      fs.failNext('writeFile', 'ENOSPC', 1)
      repo.schedule(withSession(5))
      await vi.advanceTimersByTimeAsync(301)
      expect(events).toEqual(['err:STORAGE'])
      await vi.advanceTimersByTimeAsync(5000)
      expect(events).toEqual(['err:STORAGE', 'ok'])
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('PER-07 compare-before-write', () => {
  it('an externally replaced file is merged, not overwritten', async () => {
    const fs = new MemFs()
    const base = doc('dev-a', { nodes: tree })
    seedSave(fs, base)
    const { repo } = await open(fs)
    const mine = { ...base, sessions: [session({ id: 'mine', nodeId: 'm1' })] }
    const theirs = { ...base, sessions: [session({ id: 'theirs', nodeId: 'm1' })] }
    fs.seed(ownPath(), encodeSave(theirs)) // size/mtime change behind our back
    const merged: string[] = []
    repo.handlers = { onMerged: (d) => merged.push(...d.sessions.map((s) => s.id)) }
    expect((await repo.flushSync(mine)).ok).toBe(true)
    const saved = await onDisk(fs)
    expect(saved.sessions.map((s) => s.id).sort()).toEqual(['mine', 'theirs'])
    expect(merged.sort()).toEqual(['mine', 'theirs'])
    expect(repo.getDoc().sessions).toHaveLength(2)
  })

  it('an externally replaced unreadable file is overwritten with a warning', async () => {
    const fs = new MemFs()
    seedSave(fs, doc())
    const { repo } = await open(fs)
    fs.seed(ownPath(), enc('junk junk junk'))
    expect((await repo.flushSync(withSession(3))).ok).toBe(true)
    expect((await onDisk(fs)).sessions).toHaveLength(1)
  })
})
