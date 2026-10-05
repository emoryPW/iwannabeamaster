import {
  appendFile,
  copyFile,
  mkdir,
  open,
  readdir,
  readFile,
  rename,
  stat,
  unlink,
  writeFile
} from 'node:fs/promises'

/** Error with a Node-style `code` (ENOENT, EPERM, ENOSPC, EIO, ...). */
export class FsError extends Error {
  readonly code: string
  constructor(code: string, op: string, path: string) {
    super(`${code}: ${op} '${path}'`)
    this.name = 'FsError'
    this.code = code
  }
}

/** Thrown by MemFs when a simulated crash fires. */
export class CrashError extends Error {
  constructor() {
    super('simulated crash')
    this.name = 'CrashError'
  }
}

export interface FsStat {
  size: number
  isFile: boolean
  isDirectory: boolean
  mtimeMs: number
}

export type FsOp =
  | 'readFile'
  | 'writeFile'
  | 'appendFile'
  | 'fsyncFile'
  | 'rename'
  | 'fsyncDir'
  | 'unlink'
  | 'copyFile'
  | 'stat'
  | 'readdir'
  | 'mkdir'

/** The narrow file-system surface persistence needs; every call is async and errors carry `code`. */
export interface FsPort {
  /** Decides whether `fsyncDir` matters (it is skipped on Windows). */
  readonly platform: 'posix' | 'win'
  readFile(path: string): Promise<Uint8Array>
  writeFile(path: string, bytes: Uint8Array): Promise<void>
  /** Appends to the file, creating it when absent; never truncates. */
  appendFile(path: string, bytes: Uint8Array): Promise<void>
  fsyncFile(path: string): Promise<void>
  rename(from: string, to: string): Promise<void>
  fsyncDir(dir: string): Promise<void>
  unlink(path: string): Promise<void>
  copyFile(from: string, to: string): Promise<void>
  /** Throws ENOENT when the path does not exist. */
  stat(path: string): Promise<FsStat>
  /** Entry names (not paths). */
  readdir(dir: string): Promise<string[]>
  /** Recursive; succeeds when the directory exists. */
  mkdir(dir: string): Promise<void>
}

export function errorCode(e: unknown): string | undefined {
  if (typeof e === 'object' && e !== null && 'code' in e) {
    const code = e.code
    return typeof code === 'string' ? code : undefined
  }
  return undefined
}

/** Real file system. */
export class NodeFs implements FsPort {
  readonly platform: 'posix' | 'win'
  constructor(platform: NodeJS.Platform = process.platform) {
    this.platform = platform === 'win32' ? 'win' : 'posix'
  }

  async readFile(path: string): Promise<Uint8Array> {
    return new Uint8Array(await readFile(path))
  }

  async writeFile(path: string, bytes: Uint8Array): Promise<void> {
    await writeFile(path, bytes)
  }

  async appendFile(path: string, bytes: Uint8Array): Promise<void> {
    await appendFile(path, bytes)
  }

  async fsyncFile(path: string): Promise<void> {
    const h = await open(path, 'r+')
    try {
      await h.sync()
    } finally {
      await h.close()
    }
  }

  async rename(from: string, to: string): Promise<void> {
    await rename(from, to)
  }

  async fsyncDir(dir: string): Promise<void> {
    if (this.platform === 'win') return
    const h = await open(dir, 'r')
    try {
      await h.sync()
    } finally {
      await h.close()
    }
  }

  async unlink(path: string): Promise<void> {
    await unlink(path)
  }

  async copyFile(from: string, to: string): Promise<void> {
    await copyFile(from, to)
  }

  async stat(path: string): Promise<FsStat> {
    const s = await stat(path)
    return { size: s.size, isFile: s.isFile(), isDirectory: s.isDirectory(), mtimeMs: s.mtimeMs }
  }

  async readdir(dir: string): Promise<string[]> {
    return readdir(dir)
  }

  async mkdir(dir: string): Promise<void> {
    await mkdir(dir, { recursive: true })
  }
}
