// `steam-mock.json` on disk for dev runs (PLAN 7.1); tests use memory.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import type { MockStore } from './mockAdapter'

export function fileMockStore(path: string): MockStore {
  return {
    read: () => {
      try {
        return readFileSync(path, 'utf8')
      } catch {
        return null
      }
    },
    write: (text) => {
      try {
        mkdirSync(dirname(path), { recursive: true })
        writeFileSync(path, text)
      } catch {
        // a dev convenience; never fatal
      }
    }
  }
}
