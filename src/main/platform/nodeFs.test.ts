import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { gzipBackup, writeFileAtomic } from './atomic'
import { errorCode, NodeFs } from './fsPort'

let dir = ''
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'iwbam-fs-'))
})
afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

describe('NodeFs', () => {
  it('runs every operation against the real disk', async () => {
    const fs = new NodeFs()
    const bytes = new TextEncoder().encode('data')
    await fs.mkdir(join(dir, 'a', 'b'))
    const f = join(dir, 'a', 'b', 'f.txt')
    await fs.writeFile(f, bytes)
    await fs.appendFile(f, bytes)
    await fs.fsyncFile(f)
    await fs.fsyncDir(join(dir, 'a', 'b'))
    expect(await fs.readFile(f)).toEqual(new TextEncoder().encode('datadata'))
    await fs.copyFile(f, join(dir, 'a', 'g.txt'))
    await fs.rename(join(dir, 'a', 'g.txt'), join(dir, 'a', 'h.txt'))
    expect((await fs.readdir(join(dir, 'a'))).sort()).toEqual(['b', 'h.txt'])
    expect(await fs.stat(f)).toMatchObject({ size: 8, isFile: true, isDirectory: false })
    await fs.unlink(f)
    const err = await fs.stat(f).catch((e: unknown) => e)
    expect(errorCode(err)).toBe('ENOENT')
    expect(errorCode('x')).toBeUndefined()
    expect(errorCode({ code: 1 })).toBeUndefined()
  })

  it('platform follows the argument; windows skips the directory fsync', async () => {
    expect(new NodeFs('win32').platform).toBe('win')
    expect(new NodeFs('darwin').platform).toBe('posix')
    await new NodeFs('win32').fsyncDir(join(dir, 'does-not-exist'))
  })

  it('writeFileAtomic and gzipBackup work on the real disk', async () => {
    const fs = new NodeFs()
    const f = join(dir, 'save.json')
    await writeFileAtomic(fs, f, new TextEncoder().encode('one'))
    await writeFileAtomic(fs, f, new TextEncoder().encode('two'))
    expect(new TextDecoder().decode(await fs.readFile(f))).toBe('two')
    await gzipBackup(fs, f, join(dir, 'backups', 'save.json.gz'))
    expect((await fs.readdir(dir)).sort()).toEqual(['backups', 'save.json'])
  })
})
