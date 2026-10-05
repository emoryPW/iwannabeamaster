import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import {
  cleanStaleTemps,
  dirnameOf,
  gzipBackup,
  joinPath,
  pruneBackups,
  sha256Hex,
  VerifyError,
  writeFileAtomic
} from './atomic'
import { CrashError, FsError } from './fsPort'
import { MemFs } from './memFs'

const enc = (s: string): Uint8Array => new TextEncoder().encode(s)
const dec = (b: Uint8Array | undefined): string | undefined =>
  b === undefined ? undefined : new TextDecoder().decode(b)
const OLD = enc('old-content')
const NEW = enc('new-content-longer')

async function base(platform: 'posix' | 'win' = 'posix'): Promise<MemFs> {
  const fs = new MemFs({ platform })
  await fs.mkdir('/d')
  fs.seed('/d/save.json', OLD)
  return fs
}
const noSleep = (): Promise<void> => Promise.resolve()

describe('PER-01 atomic write and crash safety', () => {
  it('writes the new bytes durably', async () => {
    const fs = await base()
    await writeFileAtomic(fs, '/d/save.json', NEW)
    fs.crash()
    expect(dec(await fs.readFile('/d/save.json'))).toBe('new-content-longer')
    expect(fs.paths()).toEqual(['/d/save.json'])
  })

  it('a kill exactly at the rename keeps the old file; the stale temp is cleaned (win)', async () => {
    const fs = await base('win')
    fs.crashAfter(2) // writeFile (0), fsyncFile (1) ok; the rename (2) crashes
    await expect(writeFileAtomic(fs, '/d/save.json', NEW, { tempId: 'a' })).rejects.toBeInstanceOf(
      CrashError
    )
    fs.reboot()
    expect(fs.paths()).toEqual(['/d/save.json', '/d/save.json.tmp-a'])
    expect(dec(fs.durableBytes('/d/save.json.tmp-a'))).toBe('new-content-longer')
    expect(dec(await fs.readFile('/d/save.json'))).toBe('old-content')
    expect(await cleanStaleTemps(fs, '/d')).toEqual(['save.json.tmp-a'])
    expect(fs.paths()).toEqual(['/d/save.json'])
    expect(dec(await fs.readFile('/d/save.json'))).toBe('old-content')
  })

  it('a kill exactly at the rename keeps the old file (posix, temp name not yet durable)', async () => {
    const fs = await base('posix')
    fs.crashAfter(2)
    await expect(writeFileAtomic(fs, '/d/save.json', NEW, { tempId: 'a' })).rejects.toBeInstanceOf(
      CrashError
    )
    fs.reboot()
    expect(dec(await fs.readFile('/d/save.json'))).toBe('old-content')
    await cleanStaleTemps(fs, '/d')
    expect(fs.paths()).toEqual(['/d/save.json'])
  })

  it('a kill at the fsync leaves an empty stale temp and the old file intact (win)', async () => {
    const fs = await base('win')
    fs.crashAfter(1) // writeFile (0) ok; fsyncFile (1) crashes
    await expect(writeFileAtomic(fs, '/d/save.json', NEW, { tempId: 'a' })).rejects.toBeInstanceOf(
      CrashError
    )
    fs.reboot()
    expect(fs.paths()).toEqual(['/d/save.json', '/d/save.json.tmp-a'])
    expect(fs.durableBytes('/d/save.json.tmp-a')).toEqual(new Uint8Array(0))
    expect(dec(await fs.readFile('/d/save.json'))).toBe('old-content')
    expect(await cleanStaleTemps(fs, '/d')).toEqual(['save.json.tmp-a'])
    expect(fs.paths()).toEqual(['/d/save.json'])
  })

  it('cleanStaleTemps tolerates a missing directory and rethrows other errors', async () => {
    const fs = new MemFs()
    expect(await cleanStaleTemps(fs, '/nope')).toEqual([])
    fs.failNext('readdir', 'EIO')
    await expect(cleanStaleTemps(fs, '/')).rejects.toBeInstanceOf(FsError)
  })

  for (const platform of ['posix', 'win'] as const) {
    it(`crash-point enumeration (${platform}): old or new is intact at every n`, async () => {
      let n = 0
      for (; n < 20; n++) {
        const fs = await base(platform)
        fs.crashAfter(n)
        let finished = true
        try {
          await writeFileAtomic(fs, '/d/save.json', NEW, { tempId: 't' })
        } catch (e) {
          expect(e).toBeInstanceOf(CrashError)
          finished = false
          fs.reboot()
        }
        if (finished) {
          // all steps ran; the new file is durable
          fs.crash()
        }
        await cleanStaleTemps(fs, '/d')
        expect(fs.paths()).toEqual(['/d/save.json'])
        const bytes = fs.durableBytes('/d/save.json')
        expect(bytes).toBeDefined()
        const h = sha256Hex(bytes ?? new Uint8Array(0))
        expect([sha256Hex(OLD), sha256Hex(NEW)]).toContain(h)
        if (finished) {
          expect(h).toBe(sha256Hex(NEW))
          break
        }
      }
      expect(n).toBeGreaterThanOrEqual(3)
    })
  }

  it('concurrent writes to one path use distinct temps', async () => {
    const fs = await base()
    await Promise.all([
      writeFileAtomic(fs, '/d/save.json', enc('AAAA')),
      writeFileAtomic(fs, '/d/save.json', enc('BBBB'))
    ])
    expect(['AAAA', 'BBBB']).toContain(dec(await fs.readFile('/d/save.json')))
    expect(fs.paths()).toEqual(['/d/save.json'])
  })

  it('a torn write is caught by the read-back and leaves the old file', async () => {
    const fs = await base()
    fs.tearNext(5)
    await expect(writeFileAtomic(fs, '/d/save.json', NEW)).rejects.toBeInstanceOf(VerifyError)
    expect(dec(await fs.readFile('/d/save.json'))).toBe('old-content')
    expect(fs.paths()).toEqual(['/d/save.json'])
  })

  it('ENOSPC and EIO surface without retry and remove the temp', async () => {
    for (const code of ['ENOSPC', 'EIO'] as const) {
      const fs = await base()
      fs.failNext('writeFile', code)
      await expect(writeFileAtomic(fs, '/d/save.json', NEW)).rejects.toMatchObject({ code })
      expect(fs.paths()).toEqual(['/d/save.json'])
    }
    const fs = await base()
    fs.failNext('rename', 'EIO', 5)
    const sleeps: number[] = []
    await expect(
      writeFileAtomic(fs, '/d/save.json', NEW, {
        sleep: (ms) => Promise.resolve(void sleeps.push(ms))
      })
    ).rejects.toMatchObject({ code: 'EIO' })
    expect(sleeps).toEqual([])
  })

  it('surfaces a directory fsync failure', async () => {
    const fs = await base()
    fs.failNext('fsyncDir', 'EIO')
    await expect(writeFileAtomic(fs, '/d/save.json', NEW)).rejects.toMatchObject({ code: 'EIO' })
  })

  it('windows skips the directory fsync', async () => {
    const fs = await base('win')
    fs.failNext('fsyncDir', 'EIO')
    await writeFileAtomic(fs, '/d/save.json', NEW)
    expect(dec(await fs.readFile('/d/save.json'))).toBe('new-content-longer')
  })
})

describe('PER-06 rename retries', () => {
  it('retries EPERM 3 times at 50/150/400 ms, then surfaces', async () => {
    const fs = await base()
    fs.failNext('rename', 'EPERM', 99)
    const sleeps: number[] = []
    await expect(
      writeFileAtomic(fs, '/d/save.json', NEW, {
        sleep: (ms) => Promise.resolve(void sleeps.push(ms))
      })
    ).rejects.toMatchObject({ code: 'EPERM' })
    expect(sleeps).toEqual([50, 150, 400])
    expect(dec(await fs.readFile('/d/save.json'))).toBe('old-content')
    expect(fs.paths()).toEqual(['/d/save.json'])
  })

  it('succeeds when a retry gets through (EBUSY, EACCES)', async () => {
    for (const code of ['EBUSY', 'EACCES'] as const) {
      const fs = await base()
      fs.failNext('rename', code, 2)
      await writeFileAtomic(fs, '/d/save.json', NEW, { sleep: noSleep })
      expect(dec(await fs.readFile('/d/save.json'))).toBe('new-content-longer')
    }
  })

  it('uses the real timer by default', async () => {
    const fs = await base()
    fs.failNext('rename', 'EPERM', 1)
    await writeFileAtomic(fs, '/d/save.json', NEW)
    expect(dec(await fs.readFile('/d/save.json'))).toBe('new-content-longer')
  })
})

describe('backups and pruning', () => {
  it('gzipBackup writes a verifiable gzip copy', async () => {
    const fs = await base()
    const dest = await gzipBackup(fs, '/d/save.json', '/b/x/save-2026-01-01.json.gz', {
      tempId: 'g'
    })
    expect(dest).toBe('/b/x/save-2026-01-01.json.gz')
    expect(dec(gunzipSync(await fs.readFile(dest)))).toBe('old-content')
  })

  it('pruneBackups keeps the newest N', async () => {
    const fs = await base()
    for (let d = 1; d <= 20; d++) {
      await fs.mkdir('/b')
      fs.seed(`/b/save-2026-01-${String(d).padStart(2, '0')}.json.gz`, enc('z'))
    }
    fs.seed('/b/README.txt', enc('keep'))
    const deleted = await pruneBackups(fs, '/b', { keep: 14 })
    expect(deleted).toHaveLength(6)
    expect(deleted[0]).toBe('save-2026-01-06.json.gz')
    const left = await fs.readdir('/b')
    expect(left).toHaveLength(15)
    expect(left).toContain('README.txt')
    expect(left).not.toContain('save-2026-01-01.json.gz')
    expect(await pruneBackups(fs, '/b', { keep: 14, match: /^none/ })).toEqual([])
    expect(await pruneBackups(fs, '/missing', { keep: 1 })).toEqual([])
    fs.failNext('readdir', 'EIO')
    await expect(pruneBackups(fs, '/b', { keep: 1 })).rejects.toBeInstanceOf(FsError)
  })
})

describe('path helpers', () => {
  it('dirnameOf and joinPath handle posix, windows and roots', () => {
    expect(dirnameOf('/a/b.txt')).toBe('/a')
    expect(dirnameOf('/a')).toBe('/')
    expect(dirnameOf('a')).toBe('.')
    expect(dirnameOf('C:\\u\\f.json')).toBe('C:\\u')
    expect(joinPath('C:\\u', 'x')).toBe('C:\\u\\x')
    expect(joinPath('/a/', 'x')).toBe('/a/x')
    expect(joinPath('/a', 'x')).toBe('/a/x')
  })
})
